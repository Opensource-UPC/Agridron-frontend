/**
 - Holds mission application state and coordinates mission-related actions.
 */

import {computed, DestroyRef, inject, Injectable, Signal, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {catchError, Observable, retry, tap, throwError} from 'rxjs';
import {FlightOperationsApi} from '../infrastructure/flight-operations-api';
import {Mission} from '../domain/model/mission.entity';
import {MissionResult} from '../domain/model/mission-result.entity';
import {OperationStatus} from '../domain/model/operation-status.entity';
import {MissionResultStore} from './mission-result.store';
import {OperationStatusStore} from './operation-status.store';
import {ParcelStore} from '../../fieldManagement/application/parcel.store';
import {MissionStatus} from '../domain/model/mission-status.enum';
import {IncidentStore} from './incident.store';
import {MissionHistory} from '../../analyticsAndReporting/domain/model/mission-history.entity';
import {MissionReport} from '../../analyticsAndReporting/domain/model/mission-report.entity';
import {ReportType} from '../../analyticsAndReporting/domain/model/report-type.enum';
import {MissionHistoryStore} from '../../analyticsAndReporting/application/mission-history.store';
import {MissionReportStore} from '../../analyticsAndReporting/application/mission-report.store';

@Injectable({
    providedIn: 'root'
})
export class MissionStore {
    private readonly flightOperationsApi = inject(FlightOperationsApi);
    private readonly destroyRef = inject(DestroyRef);
    private readonly operationStatusStore = inject(OperationStatusStore);
    private readonly missionResultStore = inject(MissionResultStore);
    private readonly parcelStore = inject(ParcelStore);
    private readonly incidentStore = inject(IncidentStore);
    private readonly missionHistoryStore = inject(MissionHistoryStore);
    private readonly missionReportStore = inject(MissionReportStore);

    /**
     - Computed signal for the count of missions
     */
    readonly missionCount = computed(() => this.missions().length);

    private readonly missionsSignal = signal<Mission[]>([]);

    /**
     - Readonly signal for the list of missions
     */
    readonly missions = this.missionsSignal.asReadonly();

    private readonly loadingSignal = signal<boolean>(false);

    private readonly errorSignal = signal<string | null>(null);

    /**
     * Loading state, exposed as a callable because the templates use `store.loading()`.
     */
    loading(): boolean {
        return this.loadingSignal();
    }

    /**
     * Current error message, exposed as a callable because the templates use `store.error()`.
     */
    error(): string | null {
        return this.errorSignal();
    }

    /**
     - Creates an instance of MissionStore and loads initial data
     */
    constructor() {
        this.loadMissions();
    }

    /**
     - Select a Mission by identifier
     -
     - @param id Mission identifier
     -
     @returns Reactive selection for the requested Mission
     */
    getMissionById = (id: number): Signal<Mission | undefined> =>
        computed(() => id ? this.missions().find(m => m.id === id) : undefined);

    /**
     * Adds a new mission. The caller subscribes so it can keep the form open and show
     * business errors (for example the 409 conflict for an occupied parcel or drone).
     *
     * @param mission The mission to add
     * @returns Stream with the mission created by the backend
     */
    addMission = (mission: Mission): Observable<Mission> => {
        this.start();
        return this.flightOperationsApi.createMission(mission).pipe(
            tap(createdMission => {
                this.missionsSignal.update(missions => [...missions, createdMission]);
                this.loadingSignal.set(false);
            }),
            catchError(err => {
                this.fail(err, 'Failed to create mission');
                return throwError(() => err);
            })
        );
    };

    /**
     - Updates an existing mission
     -
     - @param updatedMission The mission to update
     */
    updateMission = (updatedMission: Mission): void => {
        this.start();
        this.flightOperationsApi.updateMission(updatedMission).pipe(retry(2)).subscribe({
            next: updated => {
                this.missionsSignal.update(missions => missions.map(m => m.id === updated.id ? updated : m));
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to update mission')
        });
    };

    /**
     - Deletes a mission by ID
     -
     - @param id The ID of the mission to delete
     */
    deleteMission = (id: number): void => {
        this.start();
        this.flightOperationsApi.deleteMission(id).pipe(retry(2)).subscribe({
            next: () => {
                this.missionsSignal.update(missions => missions.filter(m => m.id !== id));
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to delete mission')
        });
    };

    /**
     * Authorizes a planned mission.
     * @param mission - The mission to authorize.
     */
    authorizeMission = (mission: Mission): void => {
        mission.authorize();
    };

    /**
     * Cancels a mission (scheduled, authorized or in progress).
     * @param mission - The mission to cancel.
     */
    cancelMission = (mission: Mission): void => {
        mission.cancel();
        this.flightOperationsApi.cancelMission(mission.id).pipe(retry(2)).subscribe({
            next: cancelled => {
                mission.status = cancelled.status ?? MissionStatus.CANCELLED;
                this.missionsSignal.update(missions => missions.map(m => m.id === mission.id ? mission : m));
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to cancel mission')
        });
    };

    /**
     * Starts an authorized mission.
     * @param mission - The mission to start.
     */
    startMission = (mission: Mission): void => {
        mission.start();
        this.start();
        this.flightOperationsApi.startMission(mission.id).pipe(retry(2)).subscribe({
            next: started => {
                mission.status = started.status ?? MissionStatus.IN_PROGRESS;
                this.missionsSignal.update(missions => missions.map(m => m.id === mission.id ? mission : m));
                this.recordOperationStatus(mission, 'IN_PROGRESS');
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to start mission')
        });
    };

    /**
     * Pauses a mission in progress.
     * @param mission - The mission to pause.
     */
    pauseMission = (mission: Mission): void => {
        mission.pause();
        this.recordOperationStatus(mission, 'PAUSED');
    };

    /**
     * Resumes a paused mission.
     * @param mission - The mission to resume.
     */
    resumeMission = (mission: Mission): void => {
        mission.resume();
        this.recordOperationStatus(mission, 'IN_PROGRESS');
    };

    /**
     * Reports an incident on an in progress mission.
     * @param mission - The mission to report an incident on.
     * @param description - The incident description.
     */
    reportIncident = (mission: Mission, description: string): void => {
        mission.reportIncident(description);
        this.flightOperationsApi.reportIncident(mission.id, description).pipe(retry(2)).subscribe({
            next: reported => {
                mission.reportIncident(reported.incidentDescription ?? description);
                this.missionsSignal.update(missions => missions.map(m => m.id === mission.id ? mission : m));
            },
            error: err => this.fail(err, 'Failed to report incident')
        });
    };

    /**
     * Completes a mission in progress and registers its result, history and summary report.
     * @param mission - The mission to complete.
     */
    completeMission = (mission: Mission): void => {
        const area = this.parcelStore.parcels().find(p => p.id === mission.parcelId)?.area ?? null;
        this.flightOperationsApi.completeMission(mission.id, area ?? 0.01).pipe(retry(2)).subscribe({
            next: completed => {
                mission.complete();
                this.missionsSignal.update(missions => missions.map(m => m.id === mission.id ? mission : m));
                this.recordOperationStatus(mission, 'COMPLETED');
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to complete mission')
        });

        const volume = area !== null && mission.sprayRate !== null ? area * mission.sprayRate : null;
        const observations = this.summarizeIncidents(mission.id);
        const completedAt = new Date().toISOString();

        this.missionResultStore.addMissionResult(new MissionResult(0, mission.id, area, volume, observations));
        this.missionHistoryStore.addHistory(
            new MissionHistory(0, mission.id, mission.parcelId, MissionStatus.COMPLETED, completedAt));
        this.missionReportStore.addReport(
            new MissionReport(0, mission.id, mission.parcelId, ReportType.MISSION_SUMMARY, area ?? 0, volume ?? 0, observations, completedAt, []));
    };

    /**
     - Reloads all missions from the API
     */
    reloadMissions = (): void => {
        this.loadMissions();
    }

    /**
     - Loads all missions from the API
     */
    private loadMissions = (): void => {
        this.start();
        this.flightOperationsApi.getAllMissions().pipe(
            retry(2),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: missions => {
                this.missionsSignal.set(missions);
                this.loadingSignal.set(false);
            },
            error: err => this.fail(err, 'Failed to load missions')
        });
    };

    /**
     - Sets the store state to loading and clears any previous error
     */
    private start = (): void => {
        this.loadingSignal.set(true);
        this.errorSignal.set(null);
    };

    /**
     - Normalizes unknown errors into a display-friendly message and stops loading
     -
     - @param error The error to normalize
     -
     - @param fallback The fallback message if the error is not recognized
     */
    private fail = (error: unknown, fallback: string): void => {
        const message = this.formatError(error, fallback);
        this.errorSignal.set(message);
        this.loadingSignal.set(false);
    };

    /**
     - Normalizes unknown errors into a display-friendly message
     -
     - @param error The error to normalize
     -
     - @param fallback The fallback message if the error is not recognized
     -
     @returns A normalized error message
     */
    private formatError = (error: unknown, fallback: string): string => {
        if (error instanceof Error) {
            return error.message.includes('Resource not found') ? `${fallback}: Not found` : error.message;
        }
        return fallback;
    }

    /**
     * Registers the operation status of a mission at the center of its parcel.
     * @param mission - The mission being tracked.
     * @param status - The status label to record.
     */
    private recordOperationStatus = (mission: Mission, status: string): void => {
        const parcel = this.parcelStore.parcels().find(p => p.id === mission.parcelId);
        const {latitude, longitude} = parcel?.centroid() ?? {latitude: 0, longitude: 0};
        this.operationStatusStore.addOperationStatus(
            new OperationStatus(0, mission.id, latitude, longitude, status, new Date()));
    };

    /**
     * Builds the observations of a mission from its registered incidents.
     * @param missionId - The ID of the mission.
     * @returns The incident descriptions, or a default text when there are none.
     */
    private summarizeIncidents = (missionId: number): string => {
        const descriptions = this.incidentStore.incidents()
            .filter(i => i.missionId === missionId && i.description)
            .map(i => i.description);
        return descriptions.length ? descriptions.join('; ') : 'Mission completed without incidents.';
    };
}