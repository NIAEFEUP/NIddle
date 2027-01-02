import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, Repository } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import {
  lockActive,
  softDeleteWithRequests,
} from "@/common/utils/soft-delete.utils";
import { Requestable } from "@/requests/interfaces/requestable.interface";
import { CreateProductDto } from "./dto/create-product.dto";
import { ProductFilterDto } from "./dto/product-filter.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { Product } from "./entities/product.entity";

@Injectable()
export class ProductsService
  implements Requestable<CreateProductDto, Product, UpdateProductDto>
{
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    activeAssociationId: string,
    manager: EntityManager = this.productRepository.manager,
  ): Promise<Product> {
    return manager.transaction(async (tx) => {
      const product = this.productRepository.create(createProductDto);

      // lock the association so a concurrent delete can't leave a live product behind
      product.createdBy = await lockActive(
        tx,
        Association,
        activeAssociationId,
        "pessimistic_read",
      );
      return tx.save(product);
    });
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    manager: EntityManager = this.productRepository.manager,
  ): Promise<Product> {
    return manager.transaction(async (tx) => {
      // saving a stale entity would undo concurrent changes, including a soft delete
      await lockActive(tx, Product, id);
      const product = await tx
        .withRepository(this.productRepository)
        .findOneOrFail({
          where: { id },
          relations: ["createdBy"],
        });

      this.productRepository.merge(product, updateProductDto);

      return tx.save(product);
    });
  }

  findAll(filters: ProductFilterDto): Promise<PaginatedResponseDto<Product>> {
    const { createdById, isArchived } = filters;

    return paginate(this.productRepository, filters, {
      where: {
        ...(createdById && { createdBy: { id: createdById } }),
        ...(isArchived !== undefined && { isArchived }),
      },
      relations: ["createdBy"],
      order: buildOrderClause(filters),
    });
  }

  findOne(id: string): Promise<Product> {
    return this.productRepository.findOneOrFail({
      where: { id },
      relations: ["createdBy"],
    });
  }

  async remove(
    id: string,
    manager: EntityManager = this.productRepository.manager,
  ): Promise<Product> {
    return manager.transaction(async (tx) => {
      await lockActive(tx, Product, id);
      const product = await tx
        .withRepository(this.productRepository)
        .findOneOrFail({
          where: { id },
          relations: ["createdBy"],
        });
      await softDeleteWithRequests(tx, Product, "targetProduct", id);
      return product;
    });
  }

  createFromRequest(
    payload: CreateProductDto,
    associationId: string,
    manager?: EntityManager,
  ): Promise<Product> {
    return this.create(payload, associationId, manager);
  }

  updateFromRequest(
    id: string,
    payload: UpdateProductDto,
    manager?: EntityManager,
  ): Promise<Product> {
    return this.update(id, payload, manager);
  }

  removeFromRequest(id: string, manager?: EntityManager): Promise<Product> {
    return this.remove(id, manager);
  }
}
