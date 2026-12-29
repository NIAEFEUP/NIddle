import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { ProductLinkDto } from "./product-link.dto";

export class CreateProductDto {
  /**
   * The product title.
   * @example 'TimeTable Selector'
   */
  @IsString()
  @IsNotEmpty()
  title: string;

  /**
   * The URL-friendly identifier of the product, in lowercase kebab-case.
   * @example 'timetable-selector'
   */
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "slug must be in lowercase kebab-case",
  })
  slug: string;

  /**
   * The product description.
   * @example 'O TimeTable Selector (TTS) é uma plataforma desenvolvida pelo NIFEUP onde os estudantes podem experimentar as possíveis combinações de horários que podem escolher no início de cada semestre.'
   */
  @IsString()
  @IsNotEmpty()
  description: string;

  /**
   * A short tagline for the product.
   * @example 'Planeia o teu semestre perfeito.'
   */
  @IsString()
  @IsOptional()
  slogan?: string;

  /**
   * Who the product is aimed at.
   * @example 'Comunidade Académica da Universidade do Porto'
   */
  @IsString()
  @IsOptional()
  targetAudience?: string;

  /**
   * Links related to the product, such as its social pages or the technologies it uses.
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductLinkDto)
  @IsOptional()
  links?: ProductLinkDto[];

  /**
   * Whether the product is archived.
   * @example false
   */
  @IsBoolean()
  @ValidateIf((_, value) => value !== undefined)
  isArchived?: boolean;
}
