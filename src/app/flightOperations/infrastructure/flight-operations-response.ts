/**
 * Resource representation of a mission returned by the API.
 */
import {BaseResource, BaseResponse} from "../../shared/infrastructure/base-response";
import {MissionStatus} from "../domain/model/mission-status.enum";


/**
 * Mission as returned by the backend (V301–V330).
 */
export interface MissionResource extends BaseResource {
    id: number;
    parcelId: number;
    droneId: number;
    nozzleId: number;
    title: string;
    description: string | null;
    scheduledAt: string;
    startedAt?: string | null;
    completedAt?: string | null;
    areaSprayedHectares?: number | null;
    incidentDescription?: string | null;
    status: MissionStatus;

    // Legacy fields still present in the mock API; optional so both sources work.
    requestedDate?: string;
    agrochemicalId?: number;
    operatorId?: number;
    flightHeight?: number | null;
    flightSpeed?: number | null;
    sprayRate?: number | null;
    overlap?: number | null;
}

/**
 * Payload accepted by POST /missions. Mirrors CreateMissionResource in the backend.
 */
export interface CreateMissionResource {
    parcelId: number;
    droneId: number;
    nozzleId: number;
    title: string;
    description: string | null;
    scheduledAt: string;
}

export interface MissionResponse extends BaseResponse {
    missions: MissionResource[];
}

export interface MissionResultResource extends BaseResource {
    id: number;
    missionId: number;
    treatedArea: number | null;
    appliedVolume: number | null;
    observations: string | null;
}

export interface MissionResultResponse extends BaseResponse {
    missionResults: MissionResultResource[];
}

export interface IncidentResource extends BaseResource {
    id: number;
    missionId: number;
    type: string | null;
    description: string | null;
    occurredAt: string;
}

export interface IncidentResponse extends BaseResponse {
    incidents: IncidentResource[];
}

export interface OperationStatusResource extends BaseResource {
    id: number;
    missionId: number;
    status: string;
    latitude: number;
    longitude: number;
    timestamp: string;
}

export interface OperationStatusResponse extends BaseResponse {
    operationStatuses: OperationStatusResource[];
}
