/**
 * RDS (Reference Designation System) Standard Naming Convention
 * 
 * Format: =ENT-SITE-BLDG-FLR-AREA
 * - Enterprise: =ENT (e.g., =ACME)
 * - Site: =ENT-SITE (e.g., =ACME-NYC)
 * - Building: =ENT-SITE-BLDG (e.g., =ACME-NYC-B1)
 * - Floor: =ENT-SITE-BLDG-FLR (e.g., =ACME-NYC-B1-F2)
 * - Area: =ENT-SITE-BLDG-FLR-AREA (e.g., =ACME-NYC-B1-F2-A1)
 */

const RDS_PREFIX = '=';
const RDS_SEPARATOR = '-';

/**
 * Sanitizes a code segment to be RDS-compliant
 * - Uppercase
 * - Alphanumeric only
 * - Max 10 characters
 */
export function sanitizeRdsSegment(segment: string): string {
  return segment
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .substring(0, 10);
}

/**
 * Generates an RDS code for an enterprise
 */
export function generateEnterpriseRdsCode(enterpriseCode: string): string {
  return `${RDS_PREFIX}${sanitizeRdsSegment(enterpriseCode)}`;
}

/**
 * Generates an RDS code for a site
 */
export function generateSiteRdsCode(enterpriseCode: string, siteCode: string): string {
  const entSegment = sanitizeRdsSegment(enterpriseCode);
  const siteSegment = sanitizeRdsSegment(siteCode);
  return `${RDS_PREFIX}${entSegment}${RDS_SEPARATOR}${siteSegment}`;
}

/**
 * Generates an RDS code for a building
 */
export function generateBuildingRdsCode(
  enterpriseCode: string,
  siteCode: string,
  buildingCode: string
): string {
  const entSegment = sanitizeRdsSegment(enterpriseCode);
  const siteSegment = sanitizeRdsSegment(siteCode);
  const bldgSegment = sanitizeRdsSegment(buildingCode);
  return `${RDS_PREFIX}${entSegment}${RDS_SEPARATOR}${siteSegment}${RDS_SEPARATOR}${bldgSegment}`;
}

/**
 * Generates an RDS code for a floor
 */
export function generateFloorRdsCode(
  enterpriseCode: string,
  siteCode: string,
  buildingCode: string,
  floorCode: string
): string {
  const entSegment = sanitizeRdsSegment(enterpriseCode);
  const siteSegment = sanitizeRdsSegment(siteCode);
  const bldgSegment = sanitizeRdsSegment(buildingCode);
  const flrSegment = sanitizeRdsSegment(floorCode);
  return `${RDS_PREFIX}${entSegment}${RDS_SEPARATOR}${siteSegment}${RDS_SEPARATOR}${bldgSegment}${RDS_SEPARATOR}${flrSegment}`;
}

/**
 * Generates an RDS code for an area
 */
export function generateAreaRdsCode(
  enterpriseCode: string,
  siteCode: string,
  buildingCode: string,
  floorCode: string,
  areaCode: string
): string {
  const entSegment = sanitizeRdsSegment(enterpriseCode);
  const siteSegment = sanitizeRdsSegment(siteCode);
  const bldgSegment = sanitizeRdsSegment(buildingCode);
  const flrSegment = sanitizeRdsSegment(floorCode);
  const areaSegment = sanitizeRdsSegment(areaCode);
  return `${RDS_PREFIX}${entSegment}${RDS_SEPARATOR}${siteSegment}${RDS_SEPARATOR}${bldgSegment}${RDS_SEPARATOR}${flrSegment}${RDS_SEPARATOR}${areaSegment}`;
}

/**
 * Validates if a code follows RDS format
 */
export function isValidRdsCode(code: string): boolean {
  if (!code.startsWith(RDS_PREFIX)) return false;
  const segments = code.substring(1).split(RDS_SEPARATOR);
  return segments.length >= 1 && segments.length <= 5 && 
    segments.every(seg => /^[A-Z0-9]+$/.test(seg));
}

/**
 * Parses an RDS code into its segments
 */
export function parseRdsCode(code: string): string[] {
  if (!code.startsWith(RDS_PREFIX)) return [];
  return code.substring(1).split(RDS_SEPARATOR);
}

/**
 * Gets the hierarchy level from an RDS code
 */
export function getRdsLevel(code: string): 'enterprise' | 'site' | 'building' | 'floor' | 'area' | null {
  const segments = parseRdsCode(code);
  switch (segments.length) {
    case 1: return 'enterprise';
    case 2: return 'site';
    case 3: return 'building';
    case 4: return 'floor';
    case 5: return 'area';
    default: return null;
  }
}

/**
 * Extracts the local code (last segment) from an RDS code
 */
export function getLocalCode(rdsCode: string): string {
  const segments = parseRdsCode(rdsCode);
  return segments[segments.length - 1] || '';
}
