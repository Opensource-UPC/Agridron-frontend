import {computed, DestroyRef, inject, Injectable, Signal, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {HttpClient} from '@angular/common/http';
import {TranslateService} from '@ngx-translate/core';
import {Observable, catchError, defer, finalize, retry, tap, throwError} from 'rxjs';
import {translatedError} from './Translate-error';
import {DroneStore} from './dron-store';
import {MaintenanceRecordStore} from './maintenance-record.store';
import {Drone} from '../domain/model/drone.entity';
import {DroneStatus} from '../domain/model/drone-status';
import {DroneIncident} from '../domain/model/drone-incident.entity';
import {DroneIncidentApiEndpoint} from '../infrastructure/drone-incident-api-endpoint';

/** Datos que pide el diálogo de reparación. */
export interface RepairData {
    date: string;
    description: string;
    technician: string;
}

/**
 * Incidentes y fallas de los drones (DR-006).
 *
 * Reglas: un dron fuera de servicio no se puede reportar de nuevo, y un dron tiene
 * como máximo un incidente pendiente a la vez.
 */
@Injectable({providedIn: 'root'})
export class DroneIncidentStore {
    private readonly http = inject(HttpClient);
    private readonly endpoint = new DroneIncidentApiEndpoint(this.http);
    private readonly destroyRef = inject(DestroyRef);
    private readonly translate = inject(TranslateService);
    private readonly droneStore = inject(DroneStore);
    private readonly recordStore = inject(MaintenanceRecordStore);

    private readonly incidentsSignal = signal<DroneIncident[]>([]);
    readonly incidents = this.incidentsSignal.asReadonly();

    private readonly loadingSignal = signal<boolean>(false);
    readonly loading = this.loadingSignal.asReadonly();

    private readonly errorSignal = signal<string | null>(null);
    readonly error = this.errorSignal.asReadonly();

    constructor() {
        this.load();
    }

    /** Incidente pendiente de reparación de un dron (como máximo uno). */
    getPendingIncident = (droneId: number): Signal<DroneIncident | undefined> =>
        computed(() => this.incidents().find(i => i.droneId === droneId && i.pending));

    /** Incidentes ya reparados de un dron, del más reciente al más antiguo. */
    getResolvedIncidents = (droneId: number): Signal<DroneIncident[]> =>
        computed(() => this.incidents()
            .filter(i => i.droneId === droneId && !i.pending)
            .sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? '')));

    /**
     * Reporta una falla (DR-006). El backend crea el incidente pendiente y pasa el dron a
     * fuera de servicio en una sola operación. Después se recargan los drones.
     */
    reportIncident = (drone: Drone, description: string): Observable<DroneIncident> => {
        return defer(() => {
            this.loadingSignal.set(true);
            this.errorSignal.set(null);

            if (drone.status === DroneStatus.OUT_OF_SERVICE) {
                throw new Error('Drone is already out of service');
            }
            if (this.incidents().some(i => i.droneId === drone.id && i.pending)) {
                throw new Error('Drone already has a pending incident');
            }

            return this.endpoint.report(drone.id, description);
        }).pipe(
            tap(saved => {
                this.incidentsSignal.update(list => [...list, saved]);
                this.droneStore.reloadDrones();
            }),
            catchError(err => {
                this.setError(err, 'errors.incident.report');
                return throwError(() => err);
            }),
            finalize(() => this.loadingSignal.set(false))
        );
    };

    /**
     * Registra la reparación de un incidente pendiente (DR-006). El backend crea el
     * mantenimiento correctivo, cierra el incidente y devuelve el dron a disponible en una
     * sola operación. Después se recargan los mantenimientos y los drones.
     */
    registerRepair = (incident: DroneIncident, repair: RepairData): Observable<DroneIncident> => {
        return defer(() => {
            this.loadingSignal.set(true);
            this.errorSignal.set(null);

            if (!incident.pending) {
                throw new Error('Incident is not pending');
            }

            return this.endpoint.repair(incident.id, repair.date, repair.description, repair.technician);
        }).pipe(
            tap(resolved => {
                this.incidentsSignal.update(list => list.map(i => i.id === resolved.id ? resolved : i));
                this.recordStore.reloadRecords();
                this.droneStore.reloadDrones();
            }),
            catchError(err => {
                this.setError(err, 'errors.incident.repair');
                return throwError(() => err);
            }),
            finalize(() => this.loadingSignal.set(false))
        );
    };

    private load = (): void => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);
        this.endpoint.getAll().pipe(retry(2), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: list => {
                this.incidentsSignal.set(list);
                this.loadingSignal.set(false);
            },
            error: err => {
                this.setError(err, 'errors.incident.load');
                this.loadingSignal.set(false);
            }
        });
    };

    private setError = (error: unknown, operationKey: string): void => {
        translatedError(this.translate, error, operationKey)
            .subscribe(message => this.errorSignal.set(message));
    };
}