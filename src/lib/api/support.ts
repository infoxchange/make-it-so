import { Construct } from "constructs";
import { ICertificate } from "aws-cdk-lib/aws-certificatemanager";
import { Token } from "aws-cdk-lib";
import { IxCertificate } from "../../cdk-constructs/IxCertificate.js";
import { IxDnsRecord } from "../../cdk-constructs/IxDnsRecord.js";
import { convertToBase62Hash } from "../utils/hash.js";

// Shared IX custom domain behaviour for IxHttpApi (HTTP API) and IxRestApi (REST API).

type PropsWithCustomDomain = {
  customDomain?: string | { domainName?: string };
};

/**
 * If the props don't mention customDomain at all, default it to the first site domain the IX deployment pipeline
 * passed in. Explicitly setting customDomain to undefined opts out of having a custom domain.
 */
export function applyDefaultCustomDomain(
  props: PropsWithCustomDomain,
  siteDomains: string[],
): void {
  if (!("customDomain" in props)) {
    props.customDomain = {
      domainName: siteDomains[0],
    };
  }
}

/**
 * Get a certificate for an API Gateway custom domain from the IX certificate service.
 */
export function createApiCertificate(
  scope: Construct,
  id: string,
  domainName: string,
  region: "ap-southeast-2" | "us-east-1",
): ICertificate {
  const domainCert = new IxCertificate(scope, id + "-IxCertificate", {
    domainName,
    region,
  });
  return domainCert.acmCertificate;
}

/**
 * Point the custom domain at API Gateway. API Gateway gives a separate domain for use with a CNAME rather than
 * the custom domain itself.
 *
 * The record's logical ID comes from the domain name, so it stays the same between deploys. If the domain name is
 * a token (e.g. read from SSM) its text is "${Token[TOKEN.n]}", where n depends on how many tokens were created
 * before it, so the ID comes from the construct's ID instead.
 */
export function createApiDnsRecord(
  scope: Construct,
  constructId: string,
  domainName: string,
  target: string,
): void {
  const recordId = Token.isUnresolved(domainName)
    ? `${constructId}-DnsRecord`
    : `DnsRecord-${convertToBase62Hash(domainName)}`;
  new IxDnsRecord(scope, recordId, {
    type: "CNAME",
    name: domainName,
    value: target,
    ttl: 900,
  });
}
