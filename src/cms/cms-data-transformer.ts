/**
 * CMS Data Transformer
 * Adapted from Riptik pattern
 *
 * Transforms i18n fields to {en: value} maps for CMS service compatibility
 */
export class CmsDataTransformer {
  /**
   * Transform single string value to i18n map
   * @param value String value
   * @returns {en: value} map or undefined
   */
  static toI18nMap(value: string | undefined): { en: string } | undefined {
    if (!value) return undefined;
    return { en: value };
  }

  /**
   * Transform article data for CMS service
   * Converts title, content, description to i18n maps
   */
  static transformArticleData(data: any): any {
    return {
      ...data,
      title: this.toI18nMap(data.title),
      content: this.toI18nMap(data.content),
      description: this.toI18nMap(data.description),
    };
  }

  /**
   * Transform page data for CMS service
   * Converts title, content to i18n maps
   */
  static transformPageData(data: any): any {
    return {
      ...data,
      title: this.toI18nMap(data.title),
      content: this.toI18nMap(data.content),
    };
  }

  /**
   * Transform collection data for CMS service
   * Converts name, description to i18n maps
   */
  static transformCollectionData(data: any): any {
    return {
      ...data,
      name: this.toI18nMap(data.name),
      description: this.toI18nMap(data.description),
    };
  }

  /**
   * Transform media data for CMS service
   * Converts alt_text to i18n map
   */
  static transformMediaData(data: any): any {
    return {
      ...data,
      alt_text: this.toI18nMap(data.alt_text),
    };
  }

  /**
   * Transform tag data for CMS service
   * Converts name, description to i18n maps
   */
  static transformTagData(data: any): any {
    if (!data) return {};
    return {
      ...data,
      name: this.toI18nMap(data.name) || {},  // Ensure it's always an object
      description: this.toI18nMap(data.description) || {},  // Ensure it's always an object
    };
  }

  /**
   * Transform i18n map back to string value
   * @param i18nMap {en: value} map
   * @returns String value or undefined
   */
  static fromI18nMap(i18nMap: { en?: string } | undefined): string | undefined {
    if (!i18nMap) return undefined;
    return i18nMap.en;
  }
}
