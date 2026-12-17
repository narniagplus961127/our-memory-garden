export function storageOrigin() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (endpoint) return new URL(endpoint).origin;

  const region = process.env.AWS_REGION || "ap-southeast-1";
  return `https://s3.${region}.amazonaws.com${region.startsWith("cn-") ? ".cn" : ""}`;
}
