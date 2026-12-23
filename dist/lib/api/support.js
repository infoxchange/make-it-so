import { Token } from "aws-cdk-lib";
import { IxCertificate } from "../../cdk-constructs/IxCertificate.js";
import { IxDnsRecord } from "../../cdk-constructs/IxDnsRecord.js";
import { convertToBase62Hash } from "../utils/hash.js";
/**
 * If the props don't mention customDomain at all, default it to the first site domain the IX deployment pipeline
 * passed in. Explicitly setting customDomain to undefined opts out of having a custom domain.
 */
export function applyDefaultCustomDomain(props, siteDomains) {
    if (!("customDomain" in props)) {
        props.customDomain = {
            domainName: siteDomains[0],
        };
    }
}
/**
 * Get a certificate for an API Gateway custom domain from the IX certificate service.
 */
export function createApiCertificate(scope, id, domainName, region) {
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
export function createApiDnsRecord(scope, constructId, domainName, target) {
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
