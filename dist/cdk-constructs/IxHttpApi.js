import { Api } from "sst/constructs";
import ixDeployConfig from "../deployConfig.js";
import { applyDefaultCustomDomain, createApiCertificate, createApiDnsRecord, } from "../lib/api/support.js";
export class IxHttpApi extends Api {
    constructor(scope, id, props = {}) {
        let domainName;
        if (ixDeployConfig.isIxDeploy) {
            domainName = IxHttpApi.setupCustomDomain(scope, id, props);
        }
        super(scope, id, props);
        if (ixDeployConfig.isIxDeploy) {
            this.createDnsRecords(scope, id, domainName);
        }
    }
    // This must be static because we need to call it in the constructor before super
    static setupCustomDomain(scope, id, props) {
        // Default to using domains names passed in by the pipeline as the custom domain
        if (ixDeployConfig.isIxDeploy) {
            applyDefaultCustomDomain(props, ixDeployConfig.siteDomains);
        }
        return this.setupCertificate(scope, id, props);
    }
    // This must be static because we need to call it in the constructor before super
    static setupCertificate(scope, id, props) {
        if (!props?.customDomain)
            return undefined;
        if (typeof props.customDomain === "string") {
            props.customDomain = { domainName: props.customDomain };
        }
        const domainName = props.customDomain.domainName;
        if (domainName) {
            const certificate = createApiCertificate(scope, id, domainName, "ap-southeast-2");
            props.customDomain.isExternalDomain = true;
            props.customDomain.cdk = props.customDomain.cdk ?? {};
            props.customDomain.cdk.certificate = certificate;
        }
        return domainName;
    }
    /**
     * @param domainName The custom domain as given in the props. this.cdk.domainName.name is a CloudFormation
     * reference, so the DNS record's logical ID can't come from it.
     */
    createDnsRecords(scope, id, domainName) {
        if (this.cdk.domainName?.name && this.cdk.domainName?.regionalDomainName) {
            // API Gateway has a separate domain for using with a CNAME (regionalDomainName)
            createApiDnsRecord(scope, id, domainName ?? this.cdk.domainName.name, this.cdk.domainName.regionalDomainName);
        }
    }
}
/**
 * @deprecated Renamed to IxHttpApi. IxApi still works and behaves exactly the same.
 *
 * This is a subclass rather than `export const IxApi = IxHttpApi` because SST uses the class name when it binds a
 * construct to functions: in the environment variable names (`SST_IxApi_url_<id>`), the SSM parameter paths
 * (`/sst/<app>/<stage>/IxApi/<id>/url`) and the generated types. An alias would rename those and break existing apps.
 */
export class IxApi extends IxHttpApi {
}
