import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SdkTestComponent } from './sdk-test.component';
import { MasterpassSdkTestPageComponent } from './components/masterpass-sdk-test-page/masterpass-sdk-test-page.component';
import { SdkFlowDiagramComponent } from './components/sdk-flow-diagram/sdk-flow-diagram.component';
import { MasterpassV2TestPageComponent } from './components/masterpass-v2-test-page/masterpass-v2-test-page.component';

const routes: Routes = [
  // SDK 2.0 (public/sdk/paywall-jssdk.2.0.0-alpha.0.umd.js).
  { path: '', component: MasterpassV2TestPageComponent },
  // 1.x pages: they use window.PaywallJsSdk, which the 2.0 UMD no longer defines.
  { path: 'v1', component: MasterpassSdkTestPageComponent },
  { path: 'flow-diagram', component: SdkFlowDiagramComponent },
  { path: 'old', component: SdkTestComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})

export class SdkTestRoutingModule { }
