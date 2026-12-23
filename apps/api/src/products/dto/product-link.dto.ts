import { IsEnum, IsNotEmpty, IsString, IsUrl } from "class-validator";

export enum ProductLinkTag {
  SOCIAL = "Social",
  TECHNOLOGY = "Technology",
}

export class ProductLinkDto {
  /**
   * The text shown for the link.
   * @example 'GitHub'
   */
  @IsString()
  @IsNotEmpty()
  label: string;

  /**
   * The URL the link points to.
   * @example 'https://github.com/niaefeup/tts-fe'
   */
  @IsUrl({ require_protocol: true, protocols: ["http", "https"] })
  url: string;

  /**
   * The kind of link.
   * @example 'Social'
   */
  @IsEnum(ProductLinkTag)
  tag: ProductLinkTag;
}
