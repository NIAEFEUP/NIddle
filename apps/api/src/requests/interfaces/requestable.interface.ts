import { EntityManager } from "typeorm";

/** Handlers run inside the approval transaction when given its manager. */
export interface Requestable<
  TPayload = any,
  TEntity = any,
  TUpdatePayload = Partial<TPayload>,
> {
  createFromRequest(
    payload: TPayload,
    associationId: string,
    manager?: EntityManager,
  ): Promise<TEntity>;
  updateFromRequest(
    id: string,
    payload: TUpdatePayload,
    manager?: EntityManager,
  ): Promise<TEntity>;
  removeFromRequest(id: string, manager?: EntityManager): Promise<TEntity>;
}
