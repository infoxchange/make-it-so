import { Api } from "sst/constructs";
type ConstructScope = ConstructorParameters<typeof Api>[0];
type ConstructId = ConstructorParameters<typeof Api>[1];
type ConstructProps = Exclude<ConstructorParameters<typeof Api>[2], undefined>;
export declare class IxHttpApi extends Api {
    constructor(scope: ConstructScope, id: ConstructId, props?: ConstructProps);
    private static setupCustomDomain;
    private static setupCertificate;
    /**
     * @param domainName The custom domain as given in the props. this.cdk.domainName.name is a CloudFormation
     * reference, so the DNS record's logical ID can't come from it.
     */
    private createDnsRecords;
}
/**
 * @deprecated Renamed to IxHttpApi. IxApi still works and behaves exactly the same.
 *
 * This is a subclass rather than `export const IxApi = IxHttpApi` because SST uses the class name when it binds a
 * construct to functions: in the environment variable names (`SST_IxApi_url_<id>`), the SSM parameter paths
 * (`/sst/<app>/<stage>/IxApi/<id>/url`) and the generated types. An alias would rename those and break existing apps.
 */
export declare class IxApi extends IxHttpApi {
}
export {};
//# sourceMappingURL=IxHttpApi.d.ts.map