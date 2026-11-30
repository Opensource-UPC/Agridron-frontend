import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {catchError, map} from 'rxjs/operators';
import {BaseApiEndpoint} from '../../shared/infrastructure/base-api-endpoint';
import {DroneIncident} from '../domain/model/drone-incident.entity';
import {DroneIncidentResource, DroneIncidentsResponse} from './inventory-and-resource-management-response';
import {DroneIncidentAssembler} from './drone-incident-assembler';
import {environment} from '../../../environments/environment';

/**
 * Endpoint client for drone incident operations.
 */
export class DroneIncidentApiEndpoint extends BaseApiEndpoint<
    DroneIncident, DroneIncidentResource, DroneIncidentsResponse, DroneIncidentAssembler> {

    constructor(http: HttpClient) {
        super(http, `${environment.AgriDronProviderApiBaseUrl}${environment.AgriDronProviderDroneIncidentsEndpointPath}`, new DroneIncidentAssembler());
    }

    /**
     * Crea un incidente SIN enviar el id: el servidor (json-server) lo asigna solo.
     */
    override create(entity: DroneIncident): Observable<DroneIncident> {
        const {id, ...resource} = this.assembler.toResourceFromEntity(entity);
        return this.http.post<DroneIncidentResource>(this.endpointUrl, resource).pipe(
            map(created => this.assembler.toEntityFromResource(created)),
            catchError(this.handleError('Failed to create drone incident'))
        );
    }

    /**
     * Reporta una falla (DR-006). El backend crea el incidente pendiente y pasa el dron a
     * fuera de servicio en una sola operación.
     * @param droneId - Dron con la falla.
     * @param description - Descripción de la falla.
     * @returns Stream con el incidente creado.
     */
    report(droneId: number, description: string): Observable<DroneIncident> {
        const body = {
            droneId: droneId,
            description: description
        };

        return this.http.post<DroneIncidentResource>(this.endpointUrl, body).pipe(
            map(created => this.assembler.toEntityFromResource(created)),
            catchError(this.handleError('Failed to report drone incident'))
        );
    }

    /**
     * Registra la reparación de un incidente (DR-006). El backend crea el mantenimiento
     * correctivo, cierra el incidente y devuelve el dron a disponible en una sola operación.
     * @param incidentId - Incidente que se repara.
     * @param date - Fecha de la reparación.
     * @param description - Lo que se reparó.
     * @param technician - Técnico responsable.
     * @returns Stream con el incidente reparado.
     */
    repair(incidentId: number, date: string, description: string, technician: string): Observable<DroneIncident> {
        const url = `${this.endpointUrl}/${incidentId}/repair`;
        const body = {
            date: date,
            description: description,
            technician: technician
        };

        return this.http.post<DroneIncidentResource>(url, body).pipe(
            map(resolved => this.assembler.toEntityFromResource(resolved)),
            catchError(this.handleError('Failed to register drone repair'))
        );
    }
}