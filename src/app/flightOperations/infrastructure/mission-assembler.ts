import {BaseAssembler} from "../../shared/infrastructure/base-assembler";
import {Mission} from "../domain/model/mission.entity";
import {MissionStatus} from "../domain/model/mission-status.enum";
import {CreateMissionResource, MissionResource, MissionResponse} from "./flight-operations-response";

export class MissionAssembler implements BaseAssembler<Mission, MissionResource, MissionResponse> {
    toEntitiesFromResponse = (response: MissionResponse): Mission[] =>
        response.missions.map(resource => this.toEntityFromResource(resource));

    toEntityFromResource = (resource: MissionResource): Mission => {
        const mission = new Mission(
            resource.id,
            resource.scheduledAt
                ? new Date(resource.scheduledAt)
                : (resource.requestedDate ? new Date(resource.requestedDate) : null),
            resource.parcelId,
            resource.agrochemicalId ?? 0,
            resource.droneId,
            resource.operatorId ?? 0,
            resource.flightHeight ?? null,
            resource.flightSpeed ?? null,
            resource.sprayRate ?? null,
            resource.overlap ?? null,
            resource.status
        );
        mission.title = resource.title ?? '';
        mission.description = resource.description ?? null;
        mission.nozzleId = resource.nozzleId ?? 1;
        return mission;
    };

    /**
     * Full mission representation, used by update responses. The create endpoint uses
     * {@link toCreateResourceFromEntity} so it never sends fields the backend does not accept.
     */
    toResourceFromEntity = (entity: Mission): MissionResource => ({
        id: entity.id,
        parcelId: entity.parcelId,
        droneId: entity.droneId,
        nozzleId: entity.nozzleId,
        title: entity.title,
        description: entity.description,
        scheduledAt: this.toIsoString(entity.scheduledAt),
        status: entity.status ?? MissionStatus.SCHEDULED
    });

    /**
     * Builds the exact DTO required by POST /api/v1/missions:
     * parcelId, droneId, nozzleId, title, description and scheduledAt.
     */
    toCreateResourceFromEntity = (entity: Mission): CreateMissionResource => ({
        parcelId: entity.parcelId,
        droneId: entity.droneId,
        nozzleId: entity.nozzleId,
        title: entity.title?.trim() || `Misión - lote ${entity.parcelId}`,
        description: entity.description?.trim() || null,
        scheduledAt: this.toIsoString(entity.scheduledAt)
    });

    private toIsoString(value: Date | null): string {
        if (!value) return new Date().toISOString();
        return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
    }
}
