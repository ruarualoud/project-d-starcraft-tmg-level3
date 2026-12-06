import Foundation
import AppKit
import ApplicationServices
func a(_ e:AXUIElement,_ k:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(e,k as CFString,&v) == .success ? v:nil}
let app=NSRunningApplication.runningApplications(withBundleIdentifier:"com.google.Chrome")[0]
let root=AXUIElementCreateApplication(app.processIdentifier)
guard let w=(a(root,"AXWindows") as? [AXUIElement])?.first(where:{let t=a($0,"AXTitle") as? String ?? "";return t.contains("Cloud Shell") || t.contains("云命令行")}) else{print("Cloud Shell window missing");exit(2)}
var target:AXUIElement?,isShell=false
func find(_ e:AXUIElement, _ d:Int) {
 if d>50{return}
 let r=a(e,"AXRole") as? String ?? ""
 if r=="AXWebArea", let u=a(e,"AXURL") as? URL,u.scheme=="https",u.host=="shell.aliyun.com"{isShell=true}
 if r=="AXTextField" && ["AXTitle","AXDescription"].contains(where:{(a(e,$0) as? String)=="Terminal input"}){target=e}
 for c in a(e,"AXChildren") as? [AXUIElement] ?? []{find(c,d+1)}
}
find(w,0)
guard isShell, let e=target else{print("unconfirmed shell origin or no terminal input",isShell,target != nil);exit(3)}
let input=try String(contentsOfFile:CommandLine.arguments[1],encoding:.utf8).trimmingCharacters(in:.whitespacesAndNewlines)
guard input.count<1800,!input.contains("\n") else{exit(4)}
_=app.activate(options:[.activateIgnoringOtherApps]);AXUIElementPerformAction(w,kAXRaiseAction as CFString)
guard AXUIElementSetAttributeValue(e,kAXFocusedAttribute as CFString,kCFBooleanTrue) == .success else{print("focus failed");exit(5)}
Thread.sleep(forTimeInterval:0.25)
guard app.isActive,(a(e,"AXFocused") as? Bool)==true else{print("input not active");exit(6)}
for word in input.utf8.split(separator:32,omittingEmptySubsequences:false).enumerated(){
 let txt=(word.offset==0 ? "" : " ")+String(decoding:word.element,as:UTF8.self)
 let chars=Array(txt.utf16)
 for down in [true,false]{
 let ev=CGEvent(keyboardEventSource:nil,virtualKey:0,keyDown:down)
 ev?.keyboardSetUnicodeString(stringLength:chars.count,unicodeString:chars);ev?.postToPid(app.processIdentifier)
 }
 Thread.sleep(forTimeInterval:0.012)
}
Thread.sleep(forTimeInterval:0.18)
for down in [true,false]{CGEvent(keyboardEventSource:nil,virtualKey:36,keyDown:down)?.postToPid(app.processIdentifier)}
print("command entered in verified cloud terminal")
