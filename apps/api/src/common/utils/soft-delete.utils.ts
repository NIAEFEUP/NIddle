import { EntityManager, EntityTarget, FindOptionsWhere } from "typeorm";
import { Request, RequestStatus } from "@/requests/entities/request.entity";

/**
 * Locks an active row until the transaction ends, failing if it was deleted.
 * To avoid deadlocks, lock in this order: association, event/service/product, request.
 */
export function lockActive<T extends { id: string }>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  id: string,
  mode: "pessimistic_read" | "pessimistic_write" = "pessimistic_write",
): Promise<T> {
  return manager.findOneOrFail(entity, {
    where: { id } as FindOptionsWhere<T>,
    lock: { mode },
  });
}

/** Soft deletes a row and its pending requests, as FK ON DELETE CASCADE doesn't fire. */
export async function softDeleteWithRequests<T extends { id: string }>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  targetKey:
    | "targetAssociation"
    | "targetEvent"
    | "targetService"
    | "targetProduct",
  id: string,
): Promise<void> {
  await manager.softDelete(entity, id);
  await manager.delete(Request, {
    [targetKey]: { id },
    status: RequestStatus.PENDING,
  });
}
