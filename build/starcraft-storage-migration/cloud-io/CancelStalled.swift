import Foundation
import AppKit
import ApplicationServices
func a(_ e:AXUIElement,_ k:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(e,k as CFString,&v) == .success ? v:nil}
func ch(_ e:AXUIElement)->[AXUIElement]{a(e,"AXChildren") as? [AXUIElement] ?? []}
func role(_ e:AXUIElement)->String{a(e,"AXRole") as? String ?? ""}
func label(_ e:AXUIElement)->String{["AXTitle","AXDescription","AXValue"].compactMap{a(e,$0) as? String}.joined(separator:" ")}
let app=AXUIElementCreateApplication(NSRunningApplication.runningApplications(withBundleIdentifier:"com.google.Chrome")[0].processIdentifier)
guard let w=(a(app,"AXWindows") as? [AXUIElement])?.first(where:{label($0).contains("Cloud Shell")}) else{exit(2)}
guard CommandLine.arguments.count >= 3,
 CommandLine.arguments[1].range(of:"^scm[a-z0-9]+([.]json[.]gz|[.]pad|p[0-9][0-9])$",options:.regularExpression) != nil else {exit(5)}
let src=CommandLine.arguments[1], zipped=CommandLine.arguments[2];var found:AXUIElement?
func visit(_ e:AXUIElement){if role(e)=="AXStaticText",label(e).split(separator:" ").contains(Substring(src)){found=e};for c in ch(e){visit(c)}}
visit(w)
guard var e=found else{exit(3)}
for _ in 0..<9{
 var nodes=[AXUIElement]();func collect(_ v:AXUIElement){if nodes.count>80{return};nodes.append(v);for k in ch(v){collect(k)}};collect(e)
 if nodes.contains(where:{label($0).contains(zipped)}){break}
 let icons=nodes.filter{label($0).contains("")}
 if !icons.isEmpty && nodes.contains(where:{label($0).contains("%")}){
  for icon in icons{var k=icon;for _ in 0..<4{var actions:CFArray?;AXUIElementCopyActionNames(k,&actions)
    let acts=(actions as? [String]) ?? []
    print(role(k),acts,label(k).contains(src) ? "source row" : "control")
    if acts.contains("AXPress") && !label(k).contains(src){
      if CommandLine.arguments.contains("--cancel-original-ticket-download"){print("result",AXUIElementPerformAction(k,kAXPressAction as CFString).rawValue)};exit(0)
    }
    if CFEqual(k,e){break};guard let up=a(k,"AXParent") else{break};k=up as! AXUIElement
  }}
  break
 }
 guard let u=a(e,"AXParent") else{break};e=u as! AXUIElement
}
exit(4)
