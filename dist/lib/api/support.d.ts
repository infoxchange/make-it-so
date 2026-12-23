import { Construct } from "constructs";
import { ICertificate } from "aws-cdk-lib/aws-certificatemanager";
type PropsWithCustomDomain = {
    customDomain?: string | {
        domainName?: string;
    };
};
/**
 * If the props don't mention customDomain at all, default it to the first site domain the IX deployment pipeline
 * passed in. Explicitly setting customDomain to undefined opts out of having a custom domain.
 */
export declare function applyDefaultCustomDomain(props: PropsWithCustomDomain, siteDomains: string[]): void;
/**
 * Get a certificate for an API Gateway custom domain from the IX certificate service.
 */
export declare function createApiCertificate(scope: Construct, id: string, domainName: string, region: "ap-southeast-2" | "us-east-1"): ICertificate;
/**
 * Point the custom domain at API Gateway. API Gateway gives a separate domain for use with a CNAME rather than
 * the custom domain itself.
 *
 * The record's logical ID comes from the domain name, so it stays the same between deploys. If the domain name is
 * a token (e.g. read from SSM) its text is "${Token[TOKEN.n]}", where n depends on how many tokens were created
 * before it, so the ID comes from the construct's ID instead.
 */
export declare function createApiDnsRecord(scope: Construct, constructId: string, domainName: string, target: string): void;
export {};
//# sourceMappingURL=support.d.ts.map