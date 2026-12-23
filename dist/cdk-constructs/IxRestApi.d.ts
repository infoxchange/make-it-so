import { ApiGatewayV1Api, type ApiGatewayV1ApiAuthorizer, type ApiGatewayV1ApiProps } from "sst/constructs";
import { Construct } from "constructs";
export type IxRestApiProps<Authorizers extends Record<string, ApiGatewayV1ApiAuthorizer> = Record<string, never>> = ApiGatewayV1ApiProps<Authorizers> & {
    /**
     * Turn off the default `https://{api-id}.execute-api.{region}.amazonaws.com` endpoint so that the custom domain
     * is the only way to reach the API. Shorthand for `cdk.restApi.disableExecuteApiEndpoint`.
     * @default false
     */
    disableExecuteApiEndpoint?: boolean;
};
/**
 * An API Gateway REST API (v1). Use this instead of IxHttpApi (an HTTP API) when you need REST-only features such as
 * API keys, usage plans or a resource policy.
 */
export declare class IxRestApi<Authorizers extends Record<string, ApiGatewayV1ApiAuthorizer> = Record<string, never>> extends ApiGatewayV1Api<Authorizers> {
    constructor(scope: Construct, id: string, props?: IxRestApiProps<Authorizers>);
    private static applyDisableExecuteApiEndpoint;
    /**
     * SST's ApiGatewayV1Api has no equivalent of the HTTP API's `isExternalDomain`: if it creates the domain name
     * itself it always looks up a Route 53 hosted zone and creates alias records in it, even when given a
     * certificate. IX domains are managed by the IX DNS service instead, so we create the API Gateway domain name
     * here and hand it to SST as `customDomain.cdk.domainName`. SST then only creates the base path mapping.
     */
    private static setupCustomDomain;
}
//# sourceMappingURL=IxRestApi.d.ts.map