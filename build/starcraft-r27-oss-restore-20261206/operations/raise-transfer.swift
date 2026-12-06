import Foundation
import AppKit
import ApplicationServices
func attr(_ e:AXUIElement,_ k:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(e,k as CFString,&v) == .success ? v:nil}
for (bundle,name) in [("com.apple.finder","chunk-sample"),("com.google.Chrome","OSS")] {
 let a=NSRunningApplication.runningApplications(withBundleIdentifier:bundle)[0]
 guard let w=(attr(AXUIElementCreateApplication(a.processIdentifier),"AXWindows") as? [AXUIElement])?.first(where:{(attr($0,"AXTitle") as? String ?? "").contains(name)}) else{print("window unavailable",name);exit(2)}
 if name=="chunk-sample"{
 var p=CGPoint(x:20,y:165),s=CGSize(width:530,height:480)
 AXUIElementSetAttributeValue(w,kAXPositionAttribute as CFString,AXValueCreate(.cgPoint,&p)!)
 AXUIElementSetAttributeValue(w,kAXSizeAttribute as CFString,AXValueCreate(.cgSize,&s)!)
 }
 _=a.activate(options:[.activateIgnoringOtherApps]);AXUIElementPerformAction(w,kAXRaiseAction as CFString);Thread.sleep(forTimeInterval:0.35)
}
