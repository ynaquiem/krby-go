export enum ParkingQueueAction {
  ENQUEUE = 'ENQUEUE',
  DEQUEUE = 'DEQUEUE',
  ROTATE = 'ROTATE',
  DEPART_SPECIFIC = 'DEPART_SPECIFIC',
  REJECTED = 'REJECTED'
}

export interface QueueLogSnapshot {
  step: number;
  action: ParkingQueueAction;
  vehicleNumber?: number;
  slotIndex?: number;
  message: string;
  queue: string[];
}

export class ParkingQueueManager {
  private queue: string[] = []; // index 0 is front of queue (next to be served), queue[length - 1] is back
  private readonly maxCapacity: number = 10;
  public snapshots: QueueLogSnapshot[] = [];
  private stepCounter: number = 0;
  private nextVehicleIdNum: number = 1;

  constructor() {
    this.recordSnapshot(
      ParkingQueueAction.ENQUEUE,
      undefined,
      undefined,
      "Initialized empty 10-slot FIFO Parking Queue lane."
    );
  }

  private recordSnapshot(
    action: ParkingQueueAction,
    vehicleNumber?: number,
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

  /*
   * Enqueues a vehicle into the FIFO(First In, First Out) lane. Enforces max capacity of 10.
   */
  public enqueue(): { success: boolean; vehicleId?: string; message?: string } {
    const vehicleId = `#${this.nextVehicleIdNum}`;
    const vehicleNumber = this.nextVehicleIdNum;

    if (this.queue.length >= this.maxCapacity) {
      this.recordSnapshot(
        ParkingQueueAction.REJECTED,
        vehicleNumber,
        this.queue.length,
        `[Rejected] Cannot enqueue ${vehicleId}: Drive-thru queue has reached maximum capacity (${this.maxCapacity} vehicles).`
      );
      return { success: false, message: `Queue is at maximum capacity (${this.maxCapacity} vehicles). Cannot enqueue ${vehicleId}.` };
    }

    this.queue.push(vehicleId);
    const slotIndex = this.queue.length - 1;
    this.recordSnapshot(
      ParkingQueueAction.ENQUEUE,
      vehicleNumber,
      slotIndex,
      `Vehicle ${vehicleId} joined the queue at position ${this.queue.length} (Back of line).`
    );
    this.nextVehicleIdNum++;
    return { success: true, vehicleId };
  }

  /*
   * Dequeues the front vehicle in FIFO(First In, First Out) order.
   */
  public dequeueFront(): { success: boolean; servedVehicle?: string; message?: string } {
    if (this.queue.length === 0) {
      this.recordSnapshot(
        ParkingQueueAction.REJECTED,
        undefined,
        undefined,
        `[Rejected] Cannot dequeue: Drive-thru queue is empty.`
      );
      return { success: false, message: `Drive-thru queue is empty.` };
    }

    const servedVehicle = this.queue.shift()!;
    const numericMatch = servedVehicle.match(/\d+/);
    const vehicleNumber = numericMatch ? parseInt(numericMatch[0], 10) : undefined;

    this.recordSnapshot(
      ParkingQueueAction.DEQUEUE,
      vehicleNumber,
      0,
      `Vehicle ${servedVehicle} was served at the front and left the queue (FIFO).`
    );
    return { success: true, servedVehicle };
  }

  /*
   * Allows a specific vehicle in the queue to depart out of order.
   * If the target vehicle is at the back of the queue (e.g., #10), it departs directly
   * and #9 naturally becomes the last vehicle. If it's in the middle/front, vehicle ahead rotate out.
   */
  public departsSpecific(targetVehicleId: string): { success: boolean; message?: string } {
    const index = this.queue.indexOf(targetVehicleId);
    const numericMatch = targetVehicleId.match(/\d+/);
    const vehicleNumber = numericMatch ? parseInt(numericMatch[0], 10) : undefined;

    if (index === -1) {
      this.recordSnapshot(
        ParkingQueueAction.REJECTED,
        vehicleNumber,
        undefined,
        `[Rejected] Vehicle ${targetVehicleId} is not in the queue.`
      );
      return { success: false, message: `Vehicle ${targetVehicleId} is not in the queue.` };
    }

    // If the target is at the very back of the queue, it can depart directly without rotating vehicles ahead
    if (index === this.queue.length - 1) {
      this.queue.pop();
      const newLast = this.queue.length > 0 ? this.queue[this.queue.length - 1] : 'none';
      this.recordSnapshot(
        ParkingQueueAction.DEPART_SPECIFIC,
        vehicleNumber,
        index,
        `Vehicle ${targetVehicleId} (at the back) successfully departed from the queue. Vehicle ${newLast} is now the last vehicle.`
      );
      return { success: true };
    }

    this.recordSnapshot(
      ParkingQueueAction.DEPART_SPECIFIC,
      vehicleNumber,
      index,
      `Vehicle ${targetVehicleId} at position ${index + 1} requested specific departure. Vehicles ahead will rotate out.`
    );

    const rotated: string[] = [];
    while (this.queue.length > 0) {
      const current = this.queue.shift()!;
      if (current === targetVehicleId) {
        this.recordSnapshot(
          ParkingQueueAction.DEPART_SPECIFIC,
          vehicleNumber,
          0,
          `Vehicle ${targetVehicleId} successfully exited the queue lane.`
        );
        break;
      } else {
        rotated.push(current);
        const curNumMatch = current.match(/\d+/);
        const curVehNum = curNumMatch ? parseInt(curNumMatch[0], 10) : undefined;
        this.recordSnapshot(
          ParkingQueueAction.ROTATE,
          curVehNum,
          undefined,
          `Vehicle ${current} temporarily rotates out of line.`
        );
      }
    }

    // Restore vehicles that were ahead back into the queue behind
    for (const vehicle of rotated) {
      this.queue.push(vehicle);
      const retNumMatch = vehicle.match(/\d+/);
      const retVehNum = retNumMatch ? parseInt(retNumMatch[0], 10) : undefined;
      this.recordSnapshot(
        ParkingQueueAction.ENQUEUE,
        retVehNum,
        this.queue.length - 1,
        `Vehicle ${vehicle} re-enters the back of the queue lane.`
      );
    }

    return { success: true };
  }

  public reset(): void {
    this.queue = [];
    this.snapshots = [];
    this.stepCounter = 0;
    this.nextVehicleIdNum = 1;
    this.recordSnapshot(
      ParkingQueueAction.ENQUEUE,
      undefined,
      undefined,
      "Reset parking queue manager."
    );
  }

  public getQueue(): string[] {
    return [...this.queue];
  }

  public getSnapshots(): QueueLogSnapshot[] {
    return [...this.snapshots];
  }
}