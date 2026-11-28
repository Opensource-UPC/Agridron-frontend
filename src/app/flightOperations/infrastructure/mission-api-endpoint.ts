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
}
