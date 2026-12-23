import {
  ApiGatewayV1Api,
  type ApiGatewayV1ApiAuthorizer,
  type ApiGatewayV1ApiProps,
} from "sst/constructs";
import * as apig from "aws-cdk-lib/aws-apigateway";
import { Token } from "aws-cdk-lib";
import { Construct } from "constructs";
import { getDeployConfig } from "../deployConfig.js";
import {
  applyDefaultCustomDomain,
  createApiCertificate,
  createApiDnsRecord,
} from "../lib/api/support.js";

export type IxRestApiProps<
  Authorizers extends Record<string, ApiGatewayV1ApiAuthorizer> = Record<
    string,
    never
  >,
> = ApiGatewayV1ApiProps<Authorizers> & {
  /**
   * Turn off the default `https://{api-id}.execute-api.{region}.amazonaws.com` endpoint so that the custom domain
   * is the only way to reach the API. Shorthand for `cdk.restApi.disableExecuteApiEndpoint`.
   * @default false
   */
  disableExecuteApiEndpoint?: boolean;
};

type IxDomain = {
  domainName: apig.DomainName;
  // The domain as given, rather than domainName.domainName which is a CloudFormation reference.
  name: string;
  url?: string;
};

/**
 * An API Gateway REST API (v1). Use this instead of IxHttpApi (an HTTP API) when you need REST-only features such as
 * API keys, usage plans or a resource policy.
 */
export class IxRestApi<
  Authorizers extends Record<string, ApiGatewayV1ApiAuthorizer> = Record<
    string,
    never
  >,
> extends ApiGatewayV1Api<Authorizers> {
  constructor(
    scope: Construct,
    id: string,
    props: IxRestApiProps<Authorizers> = {},
  ) {
    const { disableExecuteApiEndpoint, ...sstProps } = props;
    IxRestApi.applyDisableExecuteApiEndpoint(
      sstProps,
      disableExecuteApiEndpoint,
    );

    const deployConfig = getDeployConfig();
    let ixDomain: IxDomain | undefined;
    if (deployConfig.isIxDeploy) {
      applyDefaultCustomDomain(sstProps, deployConfig.siteDomains);
      ixDomain = IxRestApi.setupCustomDomain(scope, id, sstProps);
    }

    super(scope, id, sstProps);

    if (ixDomain) {
      // SST only fills these in when it creates the domain name itself, which we stop it from doing.
      this.cdk.domainName = ixDomain.domainName;
      // getConstructMetadata() and the stack output read the private field rather than the getter.
      (this as unknown as { _customDomainUrl?: string })._customDomainUrl =
        ixDomain.url;

      createApiDnsRecord(
        scope,
        id,
        ixDomain.name,
        ixDomain.domainName.domainNameAliasDomainName,
      );
    }
  }

  // This must be static because we need to call it in the constructor before super
  private static applyDisableExecuteApiEndpoint(
    props: Pick<ApiGatewayV1ApiProps, "customDomain" | "cdk">,
    disableExecuteApiEndpoint: boolean | undefined,
  ): void {
    if (disableExecuteApiEndpoint === undefined) return;

    const restApi = props.cdk?.restApi;
    if (restApi && Construct.isConstruct(restApi)) {
      throw new Error(
        `"disableExecuteApiEndpoint" can't be used with an imported "cdk.restApi". Set it on the imported API instead.`,
      );
    }
    if (
      restApi?.disableExecuteApiEndpoint !== undefined &&
      restApi.disableExecuteApiEndpoint !== disableExecuteApiEndpoint
    ) {
      throw new Error(
        `Use either "disableExecuteApiEndpoint" or "cdk.restApi.disableExecuteApiEndpoint", not both.`,
      );
    }
    props.cdk = {
      ...props.cdk,
      restApi: { ...restApi, disableExecuteApiEndpoint },
    };
  }

  /**
   * SST's ApiGatewayV1Api has no equivalent of the HTTP API's `isExternalDomain`: if it creates the domain name
   * itself it always looks up a Route 53 hosted zone and creates alias records in it, even when given a
   * certificate. IX domains are managed by the IX DNS service instead, so we create the API Gateway domain name
   * here and hand it to SST as `customDomain.cdk.domainName`. SST then only creates the base path mapping.
   */
  // This must be static because we need to call it in the constructor before super
  private static setupCustomDomain(
    scope: Construct,
    id: string,
    props: Pick<ApiGatewayV1ApiProps, "customDomain" | "cdk">,
  ): IxDomain | undefined {
    if (props.customDomain === undefined) return undefined;

    if (typeof props.customDomain === "string") {
      props.customDomain = { domainName: props.customDomain };
    }
    const customDomain = props.customDomain;

    // A domain name construct the caller made themselves: leave it, and its DNS, to them.
    if (customDomain.cdk?.domainName) return undefined;

    const domainName = customDomain.domainName;
    if (!domainName) {
      // No domain given and the pipeline didn't pass one in either.
      delete props.customDomain;
      return undefined;
    }

    if (customDomain.hostedZone || customDomain.cdk?.hostedZone) {
      throw new Error(
        `IxRestApi doesn't use Route 53 hosted zones for IX deployments (DNS records are created with IxDnsRecord), so "customDomain.hostedZone" and "customDomain.cdk.hostedZone" can't be set.`,
      );
    }
    if (
      !Token.isUnresolved(domainName) &&
      domainName !== domainName.toLowerCase()
    ) {
      throw new Error(
        `The domain name needs to be in lowercase: "${domainName}"`,
      );
    }

    const endpointType = customDomain.endpointType ?? "regional";
    if (endpointType !== "regional" && endpointType !== "edge") {
      throw new Error(
        `IxRestApi only supports the "regional" and "edge" custom domain endpoint types, not "${endpointType}".`,
      );
    }

    const certificate =
      customDomain.cdk?.certificate ??
      createApiCertificate(
        scope,
        id,
        domainName,
        // A regional domain needs a certificate in the API's own region; an edge-optimised one is served by
        // CloudFront, which only uses certificates in us-east-1.
        endpointType === "edge" ? "us-east-1" : "ap-southeast-2",
      );

    const apigDomainName = new apig.DomainName(scope, id + "-DomainName", {
      domainName,
      certificate,
      endpointType:
        endpointType === "edge"
          ? apig.EndpointType.EDGE
          : apig.EndpointType.REGIONAL,
      mtls: customDomain.mtls && {
        ...customDomain.mtls,
        bucket: customDomain.mtls.bucket.cdk.bucket,
      },
      securityPolicy:
        customDomain.securityPolicy === "TLS 1.0"
          ? apig.SecurityPolicy.TLS_1_0
          : customDomain.securityPolicy === "TLS 1.2"
            ? apig.SecurityPolicy.TLS_1_2
            : undefined,
    });

    const basePath = customDomain.path;
    props.customDomain = {
      path: basePath,
      cdk: { domainName: apigDomainName },
    };

    return {
      domainName: apigDomainName,
      name: domainName,
      // Matches the URL SST would give if it had created the domain itself.
      url: Token.isUnresolved(domainName)
        ? undefined
        : basePath
          ? `https://${domainName}/${basePath}/`
          : `https://${domainName}`,
    };
  }
}
