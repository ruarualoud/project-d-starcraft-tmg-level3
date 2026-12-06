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

let mapping:[Character:CGKeyCode]=["a":0,"s":1,"d":2,"f":3,"h":4,"g":5,"z":6,"x":7,"c":8,"v":9,"b":11,"q":12,"w":13,"e":14,"r":15,"y":16,"t":17,"1":18,"2":19,"3":20,"4":21,"6":22,"5":23,"=":24,"9":25,"7":26,"-":27,"8":28,"0":29,"]":30,"o":31,"u":32,"[":33,"i":34,"p":35,"l":37,"j":38,"'":39,"k":40,";":41,"\\":42,",":43,"/":44,"n":45,"m":46,".":47," ":49,"`":50]
let shiftKeys=Dictionary(uniqueKeysWithValues:zip(Array("!@#$%^&*()_+{}:\"|<>?~"),Array("1234567890-=[];'\\,./`")))
func press(_ code:CGKeyCode,_ flags:CGEventFlags=[]){
 for down in [true,false] {
 let ev=CGEvent(keyboardEventSource:nil,virtualKey:code,keyDown:down);ev?.flags=flags;ev?.postToPid(app.processIdentifier)
 Thread.sleep(forTimeInterval:0.004)
 }
}

let oldSource=TISCopyCurrentKeyboardInputSource().takeRetainedValue()
let props=[kTISPropertyInputSourceID as String:"com.apple.keylayout.ABC"] as CFDictionary
guard let english=(TISCreateInputSourceList(props,false).takeRetainedValue() as NSArray).firstObject else{print("ABC layout unavailable");exit(8)}
let englishSource=english as! TISInputSource
guard TISSelectInputSource(englishSource)==noErr else{print("temporary keyboard layout unavailable");exit(8)}
defer{TISSelectInputSource(oldSource)}
Thread.sleep(forTimeInterval:0.3)

if CommandLine.arguments.contains("--clear"){press(8,.maskControl);Thread.sleep(forTimeInterval:0.35)}
for char in input {
 let base=shiftKeys[char] ?? Character(String(char).lowercased())
 guard let code=mapping[base] else {print("unsupported character");exit(7)}
 press(code,(shiftKeys[char] != nil || char.isUppercase) ? .maskShift : [])
}
Thread.sleep(forTimeInterval:0.3);press(36)
print("sent command")
