import {computed, DestroyRef, inject, Injectable, Signal, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {HttpClient} from '@angular/common/http';
import {TranslateService} from '@ngx-translate/core';
import {translatedError} from './Translate-error';
import {forkJoin, of, retry, switchMap} from 'rxjs';
import {Drone} from '../domain/model/drone.entity';
import {DroneStatus} from '../domain/model/drone-status';
import {Nozzle, NozzleState} from '../domain/model/nozzle.entity';
import {DronApiEndpoint} from '../infrastructure/dron-api-endpoint';
import {NozzleApiEndpoint} from '../infrastructure/nozzle-api-endpoint';
import {map} from 'rxjs';
import {
    Observable,
    catchError,
    finalize,
    tap,
    throwError
} from 'rxjs';

@Injectable({providedIn: 'root'})
export class DroneStore {
    private readonly http = inject(HttpClient);
    private readonly droneEndpoint = new DronApiEndpoint(this.http);
    private readonly nozzleEndpoint = new NozzleApiEndpoint(this.http);
    private readonly destroyRef = inject(DestroyRef);
    private readonly translate = inject(TranslateService);

    private readonly dronesSignal = signal<Drone[]>([]);
    readonly drones = this.dronesSignal.asReadonly();

    private readonly nozzlesSignal = signal<Nozzle[]>([]);
    readonly nozzles = this.nozzlesSignal.asReadonly();

    private readonly loadingSignal = signal<boolean>(false);
    readonly loading = this.loadingSignal.asReadonly();

    private readonly errorSignal = signal<string | null>(null);
    readonly error = this.errorSignal.asReadonly();

    readonly droneCount = computed(() => this.drones().length);

    constructor() {
        this.loadDrones();
    }

    getDroneById = (id: number): Signal<Drone | undefined> =>
        computed(() => id ? this.drones().find(d => d.id === id) : undefined);

    getDronesByStatus = (status: DroneStatus): Signal<Drone[]> =>
        computed(() => this.drones().filter(d => d.status === status));

    getNozzleById = (id: number): Signal<Nozzle | undefined> =>
        computed(() => this.nozzles().find(n => n.id === id));

    /**
     * Registra un dron NUEVO. El backend descuenta por sí mismo una unidad
     * de la boquilla elegida, así que aquí solo se crea el dron y luego
     * se recargan las boquillas para mostrar el stock actualizado.
     */
    addDrone = (drone: Drone): Observable<Drone> => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);

        return this.droneEndpoint.create(drone).pipe(
            tap(created => this.dronesSignal.update(drones => [...drones, created])),
            switchMap(created => this.nozzleEndpoint.getAll().pipe(
                tap(nozzles => this.nozzlesSignal.set(nozzles)),
                map(() => created),
                catchError(() => of(created))   // si falla la recarga, el dron igual quedó creado
            )),
            catchError(err => {
                this.setError(err, 'errors.drone.create');
                return throwError(() => err);
            }),
            finalize(() => this.loadingSignal.set(false))
        );
    };

    /**
     * Cambia la boquilla instalada en un dron (DR-004, escenario 2).
     * El backend hace todo en una sola operación: descuenta una unidad de la boquilla nueva,
     * devuelve la retirada a bodega en el estado indicado e instala la nueva en el dron.
     * Después se recargan drones y boquillas para mostrar el stock actualizado.
     */
    changeDroneNozzle = (
        drone: Drone,
        newNozzleId: number,
        retiredState: NozzleState | null
    ): Observable<Drone> => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);

        const stateOfRetiredNozzle = retiredState ?? 'good';

        return this.droneEndpoint.changeNozzle(drone.id, newNozzleId, stateOfRetiredNozzle).pipe(
            tap(() => this.reloadDrones()),
            catchError(err => {
                this.setError(err, 'errors.drone.changeNozzle');
                return throwError(() => err);
            }),
            finalize(() => this.loadingSignal.set(false))
        );
    };

    updateDrone = (updated: Drone): Observable<Drone> => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);

        return this.droneEndpoint.update(updated, updated.id).pipe(
            tap(drone => {
                this.dronesSignal.update(drones =>
                    drones.map(d =>
                        d.id === drone.id ? drone : d
                    )
                );
            }),

            catchError(err => {
                this.setError(err, 'errors.drone.update');
                return throwError(() => err);
            }),

            finalize(() => {
                this.loadingSignal.set(false);
            })
        );
    };


    addNozzle = (nozzle: Nozzle): Observable<Nozzle> => {
        this.errorSignal.set(null);

        return this.nozzleEndpoint.create(nozzle).pipe(
            tap(created => {
                this.nozzlesSignal.update(list => [...list, created]);
            }),

            catchError(err => {
                this.setError(err, 'errors.nozzle.create');
                return throwError(() => err);
            })
        );
    };

    updateNozzle = (updated: Nozzle): Observable<Nozzle> => {
        this.errorSignal.set(null);

        return this.nozzleEndpoint.update(updated, updated.id).pipe(
            tap(saved => {
                this.nozzlesSignal.update(list =>
                    list.map(n => n.id === saved.id ? saved : n)
                );
            }),

            catchError(err => {
                this.setError(err, 'errors.nozzle.update');
                return throwError(() => err);
            })
        );
    };


    /**
     * Da de baja un dron. El backend devuelve su boquilla a bodega, por eso se recargan
     * drones y boquillas al terminar.
     */
    deleteDrone = (id: number): Observable<void> => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);

        return this.droneEndpoint.delete(id).pipe(
            tap(() => this.reloadDrones()),
            catchError(err => {
                this.setError(err, 'errors.drone.delete');
                return throwError(() => err);
            }),
            finalize(() => this.loadingSignal.set(false))
        );
    };

    reloadDrones = (): void => {
        this.loadDrones();
    };

    /**
     *
     */
    private loadDrones = (): void => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);
        forkJoin({ //Pide que se carguen los drones y las
            // boquillas
            drones: this.droneEndpoint.getAll().pipe(retry(2)),
            nozzles: this.nozzleEndpoint.getAll().pipe(retry(2))
        }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: ({drones, nozzles}) => {
                this.dronesSignal.set(drones);
                this.nozzlesSignal.set(nozzles);
                this.loadingSignal.set(false);
            },
            error: err => {
                this.setError(err, 'errors.drone.load');
                this.loadingSignal.set(false);
            }
        });
    };

    private setError = (error: unknown, operationKey: string): void => {
        translatedError(this.translate, error, operationKey)
            .subscribe(message => this.errorSignal.set(message));
    };
}