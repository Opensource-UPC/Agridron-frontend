import {BaseApiEndpoint} from "../../shared/infrastructure/base-api-endpoint";
import {Mission} from "../domain/model/mission.entity";
import {CreateMissionResource, MissionResource, MissionResponse} from "./flight-operations-response";
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {catchError, map} from "rxjs/operators";
import {environment} from "../../../environments/environment";
import {MissionAssembler} from "./mission-assembler";

export class MissionApiEndpoint extends BaseApiEndpoint<Mission, MissionResource, MissionResponse, MissionAssembler> {
    /**
     * Creates an instance of MissionApiEndpoint.
     */
    constructor(http: HttpClient) {
        super(
            http,
            `${environment.AgriDronProviderApiBaseUrl}${environment.AgriDronProviderMissionsEndpointPath}`,
            new MissionAssembler()
        );
    }

    /**
     * Sends the backend create DTO (parcelId, droneId, nozzleId, title, description, scheduledAt)
     * instead of the full domain resource, because POST /missions rejects missing required fields.
     */
    override create(entity: Mission): Observable<Mission> {
        const resource: CreateMissionResource = this.assembler.toCreateResourceFromEntity(entity);
        return this.http.post<MissionResource>(this.endpointUrl, resource).pipe(
            map(created => this.assembler.toEntityFromResource(created)),
            catchError(this.handleError('Failed to create mission'))
        );
    }

    /**
     * Starts a scheduled mission (V310). The backend exposes PATCH /missions/{id}/start,
     * not a generic PUT for status transitions.
     */
    startMission(id: number): Observable<Mission> {
        return this.http.patch<MissionResource>(`${this.endpointUrl}/${id}/start`, {}).pipe(
            map(started => this.assembler.toEntityFromResource(started)),
            catchError(this.handleError('Failed to start mission'))
        );
    }

    /**
     * Completes an in progress mission (V320). Requires the actual sprayed area.
     */
    completeMission(id: number, areaSprayedHectares: number): Observable<Mission> {
        const resource: { areaSprayedHectares: number } = { areaSprayedHectares };
        return this.http.patch<MissionResource>(`${this.endpointUrl}/${id}/complete`, resource).pipe(
            map(completed => this.assembler.toEntityFromResource(completed)),
            catchError(this.handleError('Failed to complete mission'))
        );
    }

    /**
     * Cancels a scheduled or in progress mission (V330).
     */
    cancelMission(id: number): Observable<Mission> {
        return this.http.patch<MissionResource>(`${this.endpointUrl}/${id}/cancel`, {}).pipe(
            map(cancelled => this.assembler.toEntityFromResource(cancelled)),
            catchError(this.handleError('Failed to cancel mission'))
        );
    }

    /**
     * Reports an incident on an in progress mission (V340).
     */
    reportIncident(id: number, description: string): Observable<Mission> {
        const resource: { description: string } = { description };
        return this.http.post<MissionResource>(`${this.endpointUrl}/${id}/incidents`, resource).pipe(
            map(reported => this.assembler.toEntityFromResource(reported)),
            catchError(this.handleError('Failed to report incident'))
        );
    }
}
