import Foundation
import AppKit
import ApplicationServices
import Carbon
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

// Paste only this public signing program or a non-secret terminal command.
let board=NSPasteboard.general
let saved=(board.pasteboardItems ?? []).map { item in
    item.types.compactMap { t in item.data(forType:t).map { (t,$0) } }
}
func pressKey(_ code:CGKeyCode,_ flags:CGEventFlags=[]) {
 for down in [true,false] {
  let event=CGEvent(keyboardEventSource:nil,virtualKey:code,keyDown:down)
  event?.flags=flags;event?.postToPid(app.processIdentifier)
  Thread.sleep(forTimeInterval:0.075)
 }
}
board.clearContents();board.setString(input,forType:.string)
let count=board.changeCount
defer {
 if board.changeCount==count {
  board.clearContents()
  let items=saved.map { values -> NSPasteboardItem in
   let item=NSPasteboardItem();for (key,data) in values {item.setData(data,forType:key)};return item
  }
  board.writeObjects(items)
 }
}
if CommandLine.arguments.contains("--clear"){pressKey(8,.maskControl)}
pressKey(9,.maskCommand)
Thread.sleep(forTimeInterval:0.65)
pressKey(36)
print("submitted to verified Cloud Shell")
