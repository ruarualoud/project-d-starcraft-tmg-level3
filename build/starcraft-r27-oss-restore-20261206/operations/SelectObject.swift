import Foundation
import AppKit
import ApplicationServices
let file=CommandLine.arguments.contains("--part-1") ? "r27-fd35bb94-00001.part" : "sc-r27-fd35bb94.tar.gpg"
func attr(_ el:AXUIElement,_ k:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(el,k as CFString,&v) == .success ? v:nil}
func label(_ e:AXUIElement,_ k:String)->String{attr(e,k) as? String ?? ""}
func children(_ e:AXUIElement)->[AXUIElement]{attr(e,"AXChildren") as? [AXUIElement] ?? []}
let chrome=NSRunningApplication.runningApplications(withBundleIdentifier:"com.google.Chrome")[0]
let app=AXUIElementCreateApplication(chrome.processIdentifier)
guard let window=(attr(app,"AXWindows") as? [AXUIElement])?.first(where:{label($0,"AXTitle").contains("OSS")}) else{exit(1)}
var files=[AXUIElement]()
func find(_ e:AXUIElement,_ depth:Int){
 if depth>50{return}
 if label(e,"AXRole")=="AXStaticText" && [label(e,"AXValue"),label(e,"AXDescription"),label(e,"AXTitle")].contains(file){files.append(e)}
 for c in children(e){find(c,depth+1)}
}
find(window,0)
for f in files {
 var node=f
 for _ in 0..<11 {
  var checks=[AXUIElement](),other=false,nodes=0
  func collect(_ e:AXUIElement){
   if nodes>125{return};nodes+=1
   let role=label(e,"AXRole")
   if role=="AXCheckBox"{checks.append(e)}
   if [label(e,"AXTitle"),label(e,"AXValue"),label(e,"AXDescription")].contains("starcraft-oss-test.txt"){other=true}
   for c in children(e){collect(c)}
  }
  collect(node)
  if nodes>125 || other || checks.count>1 {break}
  if checks.count==1 {
   let c=checks[0];let was=(attr(c,"AXValue") as? NSNumber)?.boolValue ?? false
   guard attr(c,"AXEnabled") as? Bool != false else{exit(4)}
   if CommandLine.arguments.contains("--select") && !was {
    guard AXUIElementPerformAction(c,kAXPressAction as CFString) == .success else{exit(5)}
   }
   print("matched single ciphertext row",file,"previously selected",was);exit(0)
  }
  guard let up=attr(node,"AXParent") else{break};node=up as! AXUIElement
 }
}
print("No exact selectable ciphertext row",files.count);exit(3)
