import Foundation
import AppKit
import ApplicationServices

let args=CommandLine.arguments
let mode=args.count>1 ? args[1] : "read"
let pattern=args.count>2 ? args[2] : "."
let wantedRoles=args.count>3 ? Set(args[3].split(separator:",").map(String.init)) : []
let which=args.count>4 ? (Int(args[4]) ?? 0) : 0
let rx=try NSRegularExpression(pattern:pattern,options:[.caseInsensitive])
func matches(_ s:String)->Bool{rx.firstMatch(in:s,range:NSRange(s.startIndex...,in:s)) != nil}
func attr(_ el:AXUIElement,_ key:String)->CFTypeRef?{var v:CFTypeRef?;return AXUIElementCopyAttributeValue(el,key as CFString,&v) == .success ? v : nil}
func textAttr(_ e:AXUIElement,_ k:String)->String{attr(e,k) as? String ?? ""}
let chrome=NSRunningApplication.runningApplications(withBundleIdentifier:"com.google.Chrome").first!
let app=AXUIElementCreateApplication(chrome.processIdentifier)
AXUIElementSetAttributeValue(app,"AXManualAccessibility" as CFString,kCFBooleanTrue)
guard let windows=attr(app,"AXWindows") as? [AXUIElement],let win=windows.first(where:{(textAttr($0,"AXTitle").contains("下载") || textAttr($0,"AXTitle").lowercased().contains("download"))}) else {print("no window");exit(1)}
var candidates=[AXUIElement](),menu=[String](),count=0
func visit(_ e:AXUIElement,_ inWeb:Bool,_ depth:Int){
 if depth>60 || count>=9000{return};count+=1
 let role=textAttr(e,"AXRole")
 let web=inWeb || role=="AXWebArea" || role=="AXSheet"
 if web && (wantedRoles.isEmpty || wantedRoles.contains(role)){
 let labels=(["AXTitle","AXDescription","AXHelp"].map{textAttr(e,$0)} + (role=="AXStaticText" ? [textAttr(e,"AXValue")] : [])).map{$0.trimmingCharacters(in:.whitespacesAndNewlines)}.filter{!$0.isEmpty}
 let match=labels.first(where:matches)
 if match != nil || (labels.isEmpty && matches("(unlabelled)")){
 let orig=match ?? "(unlabelled)"
 let safe=orig.replacingOccurrences(of:#"https?://\S+|[A-Za-z0-9_/+=.-]{30,}|[0-9]{7,}|[\w.+-]+@[\w.-]+"#,with:"[…]",options:.regularExpression).replacingOccurrences(of:"\n",with:" ")
 let value=(role=="AXRadioButton" || role=="AXCheckBox") ? String(describing:attr(e,"AXValue") ?? "" as CFString) : ""
 menu.append("\(candidates.count) \(role) \(String(safe.prefix(135))) \(value)")
 candidates.append(e)
 }
 }
 if let children=attr(e,"AXChildren") as? [AXUIElement]{for c in children{visit(c,web,depth+1)}}
}
visit(win,false,0)
if mode=="context"{
 for (i,btn) in candidates.enumerated(){
  var top=btn
  for depth in 0..<9 {
   var labels=[String]();var total=0;var buttonCount=0
   func collect(_ a:AXUIElement){
    if total>145{return};total+=1
    let r=textAttr(a,"AXRole")
    if r=="AXButton"{buttonCount+=1}
    if r=="AXStaticText" || r=="AXHeading" || r=="AXLink"{let l=[textAttr(a,"AXValue"),textAttr(a,"AXTitle"),textAttr(a,"AXDescription")].first(where:{!$0.isEmpty}) ?? "";if !l.isEmpty{labels.append(l)}}
    if let ch=attr(a,"AXChildren") as? [AXUIElement]{for t in ch{collect(t)}}
   }
   collect(top)
   if total>145||buttonCount>1{break}
   if labels.contains(where:{$0.contains("对象存储 OSS")}){print(i,depth,labels.filter{$0.count<200}.prefix(14).joined(separator:" / "));break}
   guard let next=attr(top,"AXParent") else{break};top=next as! AXUIElement
  }
 }
 exit(0)
}
if mode=="read"{print(menu.prefix(130).joined(separator:"\n"));print("matches",candidates.count);exit(0)}
guard (0..<candidates.count).contains(which) else{print("missing",candidates.count);exit(2)}
let e=candidates[which]
if mode=="show" || mode=="click" || mode=="state"{
 let ena=attr(e,"AXEnabled") as? Bool ?? true
 if mode=="show" || mode=="click" {AXUIElementPerformAction(e,"AXScrollToVisible" as CFString);Thread.sleep(forTimeInterval:0.25)}
 var pt=CGPoint.zero;var sz=CGSize.zero
 if let pos=attr(e,"AXPosition"){AXValueGetValue(pos as! AXValue,.cgPoint,&pt)}
 if let size=attr(e,"AXSize"){AXValueGetValue(size as! AXValue,.cgSize,&sz)}
 print(menu[which],"enabled",ena,"rect",pt.x,pt.y,sz.width,sz.height)
 if mode=="click"{
 guard ena,sz.width>0,sz.height>0,chrome.isActive else{exit(4)}
 let center=CGPoint(x:pt.x+sz.width/2,y:pt.y+sz.height/2)
 let system=AXUIElementCreateSystemWide();var hit:AXUIElement?;guard AXUIElementCopyElementAtPosition(system,Float(center.x),Float(center.y),&hit) == .success else{print("no hit");exit(4)}
 var target=hit;var same=false
 for _ in 0..<8{guard let t=target else{break};if CFEqual(t,e){same=true;break};if let parent=attr(t,"AXParent"){target=(parent as! AXUIElement)}else{break}}
 guard same else{print("occluded");exit(4)}
 for t in [CGEventType.leftMouseDown,CGEventType.leftMouseUp]{CGEvent(mouseEventSource:nil,mouseType:t,mouseCursorPosition:center,mouseButton:.left)?.post(tap:.cghidEventTap)}
 }
 exit(0)
}
if mode=="fields"{
 for (i,ctrl) in candidates.enumerated(){
  let ph=textAttr(ctrl,"AXPlaceholderValue")
  let value=textAttr(ctrl,"AXValue")
  let trim=value.count<64 && (value.contains("华") || value.contains("杭州") || value.contains("北京") || value.contains("上海") || value.hasPrefix("sc-backup-test")) ? value : ""
  var p=CGPoint.zero
  if let v=attr(ctrl,"AXPosition"){AXValueGetValue(v as! AXValue,.cgPoint,&p)}
  print(i,textAttr(ctrl,"AXRole"), ph, trim,p.x,p.y)
 }
 exit(0)
}
if mode=="type"{
 guard let entry=ProcessInfo.processInfo.environment["PILOT_INPUT"],entry.hasPrefix("sc-backup-test-"), entry.count<63, textAttr(e,"AXRole")=="AXTextField" else{exit(5)}
 AXUIElementPerformAction(e,"AXScrollToVisible" as CFString)
 guard AXUIElementSetAttributeValue(e,"AXFocused" as CFString,kCFBooleanTrue) == .success,attr(e,"AXFocused") as? Bool == true,chrome.isActive else{print("focus failed");exit(6)}
 let a=Array(entry.utf16)
 for down in [true,false]{let ev=CGEvent(keyboardEventSource:nil,virtualKey:0,keyDown:down);ev?.keyboardSetUnicodeString(stringLength:a.count,unicodeString:a);ev?.post(tap:.cghidEventTap)}
 Thread.sleep(forTimeInterval:0.15);print("field filled",textAttr(e,"AXValue")==entry);exit(0)
}
if mode=="press"{let res=AXUIElementPerformAction(e,kAXPressAction as CFString);print(menu[which],res.rawValue); if res != .success {exit(3)}}
if mode=="focus"{let res=AXUIElementSetAttributeValue(e,kAXFocusedAttribute as CFString,kCFBooleanTrue);print(menu[which],res.rawValue);if res != .success {exit(3)}}

