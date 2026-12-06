import Foundation
import AppKit
import ApplicationServices
func attr(_ e:AXUIElement,_ k:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(e,k as CFString,&v) == .success ? v:nil}
func str(_ e:AXUIElement,_ k:String)->String{attr(e,k) as? String ?? ""}
func rect(_ e:AXUIElement)->CGRect?{var p=CGPoint.zero,s=CGSize.zero;guard let pv=attr(e,"AXPosition"),let sv=attr(e,"AXSize"), AXValueGetValue(pv as! AXValue,.cgPoint,&p),AXValueGetValue(sv as! AXValue,.cgSize,&s),s.width>1,s.height>1 else{return nil};return CGRect(origin:p,size:s)}
func point(_ e:AXUIElement)->CGPoint?{guard let r=rect(e) else{return nil};return CGPoint(x:r.midX,y:r.midY)}
func hit(_ p:CGPoint)->AXUIElement?{var h:AXUIElement?;AXUIElementCopyElementAtPosition(AXUIElementCreateSystemWide(),Float(p.x),Float(p.y),&h);return h}
func isMatch(_ e:AXUIElement,_ x:String)->Bool{["AXValue","AXTitle","AXDescription","AXFilename"].contains{str(e,$0)==x}}
func find(_ e:AXUIElement,_ text:String,_ pid:pid_t,_ depth:Int)->CGPoint?{
 if depth>39{return nil}
 if isMatch(e,text),let p=point(e),let h=hit(p){var act:pid_t=0;AXUIElementGetPid(h,&act);if act==pid{return p};print("covered",text,p,NSRunningApplication(processIdentifier:act)?.localizedName ?? "unknown")}
 for child in (attr(e,"AXChildren") as? [AXUIElement]) ?? []{if let r=find(child,text,pid,depth+1){return r}}
 return nil
}
guard let f=NSRunningApplication.runningApplications(withBundleIdentifier:"com.apple.finder").first,let c=NSRunningApplication.runningApplications(withBundleIdentifier:"com.google.Chrome").first else{exit(2)}
guard let fw=(attr(AXUIElementCreateApplication(f.processIdentifier),"AXWindows") as? [AXUIElement])?.first(where:{str($0,"AXTitle")=="chunk-sample"}),let cw=(attr(AXUIElementCreateApplication(c.processIdentifier),"AXWindows") as? [AXUIElement])?.first(where:{str($0,"AXTitle").contains("OSS")}) else{print("expected Finder or Chrome window unavailable");exit(3)}
guard let src=find(fw,"r27-fd35bb94-00001.part",f.processIdentifier,0) else{print("test file not visible in its Finder window");exit(4)}
guard let dst=find(cw,"将目录或多个文件拖拽到此进行扫描",c.processIdentifier,0) else{print("OSS drop area not visible");exit(5)}
print("verified Finder file and OSS drop area",Int(src.x),Int(src.y),Int(dst.x),Int(dst.y))
guard CommandLine.arguments.contains("--stage-file") else{exit(0)}
func send(_ type:CGEventType,_ p:CGPoint){let ev=CGEvent(mouseEventSource:nil,mouseType:type,mouseCursorPosition:p,mouseButton:.left);ev?.setIntegerValueField(.mouseEventClickState,value:1);ev?.post(tap:.cghidEventTap)}
send(.mouseMoved,src);Thread.sleep(forTimeInterval:0.12);send(.leftMouseDown,src);Thread.sleep(forTimeInterval:0.32)
for i in 1...40{let t=Double(i)/40;send(.leftMouseDragged,CGPoint(x:src.x+t*(dst.x-src.x),y:src.y+t*(dst.y-src.y)));Thread.sleep(forTimeInterval:0.035)}
Thread.sleep(forTimeInterval:0.5);send(.leftMouseUp,dst);print("file drop sent")

