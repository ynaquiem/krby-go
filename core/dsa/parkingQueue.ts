export enum ParkingAction {
  ARRIVE = 'ARRIVE',
  TEMP_EXIT = 'TEMP_EXIT',
  DEPART = 'DEPART',
  RE_ENTER = 'RE_ENTER',
  REJECTED = 'REJECTED'
}

export interface QueueLogSnapshot {
  step: number;
  action: ParkingAction;
  vehicleNumber?: string;
  slotIndex?: number;
  message: string;
  queue: string[];
}

export class ParkingQueueManager {
  private queue: string[] = []; // index 0 is front of queue, queue[length - 1] is back
  private readonly maxCapacity: number = 10;
  public snapshots: QueueLogSnapshot[] = [];
  private stepCounter: number = 0;
  private nextVehicleIdNum: number = 1;

  constructor() {
    // Removed initial dummy snapshots as per requirements
  }

  private recordSnapshot(
    action: ParkingAction,
    vehicleNumber?: string,
    slotIndex?: number,
    message: string = ""
  ): void {
    this.snapshots.push({
      step: this.stepCounter++,
      action,
      vehicleNumber,
      slotIndex,
      message,
      queue: [...this.queue]
    });
  }

  /**
   * Enqueues a vehicle into the FIFO lane with optional custom plate/ID support.
   */
  public enqueue(customVehicleId?: string): { success: boolean; vehicleId?: string; message?: string } {
    const assignedId = customVehicleId ? customVehicleId.trim() : `#${this.nextVehicleIdNum}`;

    if (this.queue.includes(assignedId)) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        assignedId,
        this.queue.indexOf(assignedId),
        `[Rejected] Vehicle ${assignedId} is already in the queue.`
      );
      return { success: false, message: `Vehicle ${assignedId} is already in the queue.` };
    }

    if (this.queue.length >= this.maxCapacity) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        assignedId,
        this.queue.length,
        `[Rejected] Cannot enqueue ${assignedId}: Drive-thru queue has reached maximum capacity (${this.maxCapacity} vehicles).`
      );
      return { success: false, message: `Queue is at maximum capacity (${this.maxCapacity} vehicles). Cannot enqueue ${assignedId}.` };
    }

    this.queue.push(assignedId);
    const slotIndex = this.queue.length - 1;
    this.recordSnapshot(
      ParkingAction.ARRIVE,
      assignedId,
      slotIndex,
      `Vehicle ${assignedId} joined the queue at position ${this.queue.length} (Back of line).`
    );
    if (!customVehicleId) {
      this.nextVehicleIdNum++;
    }
    return { success: true, vehicleId: assignedId };
  }

  /**
   * Dequeues the front vehicle in FIFO order.
   */
  public dequeueFront(): { success: boolean; servedVehicle?: string; message?: string } {
    if (this.queue.length === 0) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        undefined,
        undefined,
        `[Rejected] Cannot dequeue: Drive-thru queue is empty.`
      );
      return { success: false, message: `Drive-thru queue is empty.` };
    }

    const servedVehicle = this.queue.shift()!;
    this.recordSnapshot(
      ParkingAction.DEPART,
      servedVehicle,
      0,
      `Vehicle ${servedVehicle} was served at the front and left the queue (FIFO).`
    );
    return { success: true, servedVehicle };
  }

  /**
   * Specific departure method with rotation support.
   */
  public departSpecific(targetVehicleId: string): { success: boolean; message?: string } {
    const vehicleId = targetVehicleId.trim();
    const index = this.queue.indexOf(vehicleId);

    if (index === -1) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        vehicleId,
        undefined,
        `[Rejected] Vehicle ${vehicleId} is not in the queue.`
      );
      return { success: false, message: `Vehicle ${vehicleId} is not in the queue.` };
    }

    // If target is at the very back of the queue, departs directly without rotating vehicles ahead
    if (index === this.queue.length - 1) {
      this.queue.pop();
      const newLast = this.queue.length > 0 ? this.queue[this.queue.length - 1] : 'none';
      this.recordSnapshot(
        ParkingAction.DEPART,
        vehicleId,
        index,
        `Vehicle ${vehicleId} (at the back) successfully departed from the queue. Vehicle ${newLast} is now the last vehicle.`
      );
      return { success: true };
    }

    this.recordSnapshot(
      ParkingAction.DEPART,
      vehicleId,
      index,
      `Vehicle ${vehicleId} at position ${index + 1} requested specific departure. Vehicles ahead will rotate out.`
    );

    const rotated: string[] = [];
    while (this.queue.length > 0) {
      const current = this.queue.shift()!;
      if (current === vehicleId) {
        this.recordSnapshot(
          ParkingAction.DEPART,
          vehicleId,
          0,
          `Vehicle ${vehicleId} successfully exited the queue lane.`
        );
        break;
      } else {
        rotated.push(current);
        this.recordSnapshot(
          ParkingAction.TEMP_EXIT,
          current,
          undefined,
          `Vehicle ${current} temporarily rotates out of line.`
        );
      }
    }

    // Restore vehicles ahead bakc into the queue behind the departed vehicle
    for (const vehicle of rotated) {
      this.queue.push(vehicle);
      this.recordSnapshot(
        ParkingAction.RE_ENTER,
        vehicle,
        this.queue.length - 1,
        `Vehicle ${vehicle} re-enters the back of the queue lane.`
      );
    }

    return { success: true };
  }

  /**
   * Backward-compatible alias for departSpecific.
   */
  public departsSpecific(targetVehicleId: string): { success: boolean; message?: string } {
    return this.departSpecific(targetVehicleId);
  }

  public reset(): void {
    this.queue = [];
    this.snapshots = [];
    this.stepCounter = 0;
    this.nextVehicleIdNum = 1;
  }

  public getQueue(): string[] {
    return [...this.queue];
  }

  public getSnapshots(): QueueLogSnapshot[] {
    return [...this.snapshots];
  }
}