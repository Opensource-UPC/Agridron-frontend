import {MissionStatus} from "./mission-status.enum";

export class Mission {
    #id!: number;
    #requestedDate!: Date | null;
    #parcelId!: number;
    #agrochemicalId!: number;
    #droneId!: number;
    #operatorId!: number;
    #flightHeight!: number | null;
    #flightSpeed!: number | null;
    #sprayRate!: number | null;
    #overlap!: number | null;
    #status!: MissionStatus | null;

    // Fields required by the current backend contract (V301).
    #title: string = '';
    #description: string | null = null;
    #nozzleId: number = 1;
    #incidentDescription: string | null = null;

    constructor(id: number, requestedDate: Date | null, parcelId: number, agrochemicalId: number, droneId: number, operatorId: number, flightHeight: number | null, flightSpeed: number | null, sprayRate: number | null, overlap: number | null, status: MissionStatus) {
        this.#id = id;
        this.#requestedDate = requestedDate;
        this.#parcelId = parcelId;
        this.#agrochemicalId = agrochemicalId;
        this.#droneId = droneId;
        this.#operatorId = operatorId;
        this.#flightHeight = flightHeight;
        this.#flightSpeed = flightSpeed;
        this.#sprayRate = sprayRate;
        this.#overlap = overlap;
        this.#status = status;
    }

    get id(): number {
        return this.#id;
    }

    set id(value: number) {
        this.#id = value;
    }

    get requestedDate(): Date | null {
        return this.#requestedDate;
    }

    set requestedDate(value: Date | null) {
        this.#requestedDate = value;
    }

    /** Backend field name for the planned start time; kept as an alias of requestedDate. */
    get scheduledAt(): Date | null {
        return this.#requestedDate;
    }

    set scheduledAt(value: Date | null) {
        this.#requestedDate = value;
    }

    get title(): string {
        return this.#title;
    }

    set title(value: string) {
        this.#title = value;
    }

    get description(): string | null {
        return this.#description;
    }

    set description(value: string | null) {
        this.#description = value;
    }

    get incidentDescription(): string | null {
        return this.#incidentDescription;
    }

    set incidentDescription(value: string | null) {
        this.#incidentDescription = value;
    }

    get nozzleId(): number {
        return this.#nozzleId;
    }

    set nozzleId(value: number) {
        this.#nozzleId = value;
    }

    get parcelId(): number {
        return this.#parcelId;
    }

    set parcelId(value: number) {
        this.#parcelId = value;
    }

    get agrochemicalId(): number {
        return this.#agrochemicalId;
    }

    set agrochemicalId(value: number) {
        this.#agrochemicalId = value;
    }

    get droneId(): number {
        return this.#droneId;
    }

    set droneId(value: number) {
        this.#droneId = value;
    }

    get operatorId(): number {
        return this.#operatorId;
    }

    set operatorId(value: number) {
        this.#operatorId = value;
    }

    get flightHeight(): number | null {
        return this.#flightHeight;
    }

    set flightHeight(value: number | null) {
        this.#flightHeight = value;
    }

    get flightSpeed(): number | null {
        return this.#flightSpeed;
    }

    set flightSpeed(value: number | null) {
        this.#flightSpeed = value;
    }

    get sprayRate(): number | null {
        return this.#sprayRate;
    }

    set sprayRate(value: number | null) {
        this.#sprayRate = value;
    }

    get overlap(): number | null {
        return this.#overlap;
    }

    set overlap(value: number | null) {
        this.#overlap = value;
    }

    get status(): MissionStatus | null {
        return this.#status;
    }

    set status(value: MissionStatus | null) {
        this.#status = value;
    }

    /** MI-006: a mission can be edited (rescheduled) only while it has not started. */
    canBeEdited(): boolean {
        return this.#status === MissionStatus.SCHEDULED
            || this.#status === MissionStatus.PLANNED
            || this.#status === MissionStatus.AUTHORIZED;
    }

    authorize(): void { if (this.#status === MissionStatus.SCHEDULED || this.#status === MissionStatus.PLANNED) this.#status = MissionStatus.AUTHORIZED; }
    start(): void     { if (this.#status === MissionStatus.SCHEDULED || this.#status === MissionStatus.AUTHORIZED) this.#status = MissionStatus.IN_PROGRESS; }
    pause(): void     { if (this.#status === MissionStatus.IN_PROGRESS) this.#status = MissionStatus.PAUSED; }
    resume(): void    { if (this.#status === MissionStatus.PAUSED) this.#status = MissionStatus.IN_PROGRESS; }
    complete(): void  { if (this.#status === MissionStatus.IN_PROGRESS) this.#status = MissionStatus.COMPLETED; }
    cancel(): void    { if (this.#status !== MissionStatus.COMPLETED) this.#status = MissionStatus.CANCELLED; }

    /**
     * Attaches an incident description to an in progress mission.
     * @param description the incident description
     */
    reportIncident(description: string): void {
        if (description == null || description.trim().length === 0) {
            throw new Error('incident description is required');
        }
        this.#incidentDescription = description.trim();
    }
}