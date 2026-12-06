import AppKit
import Vision
import CoreGraphics
import Foundation
guard let wins=CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],kCGNullWindowID) as? [[String:Any]],
 let win=wins.first(where:{ row in (row[kCGWindowOwnerName as String] as? String)=="Google Chrome" && ((row[kCGWindowName as String] as? String ?? "").contains("Cloud Shell") || (row[kCGWindowName as String] as? String ?? "").contains("云命令行")) }), let id=win[kCGWindowNumber as String] as? Int else{print("official shell window not visible");exit(2)}
let tool=Process();tool.executableURL=URL(fileURLWithPath:"/usr/sbin/screencapture");let file=URL(fileURLWithPath:CommandLine.arguments[1]);tool.arguments=["-x","-l",String(id),file.path];try tool.run();tool.waitUntilExit();guard tool.terminationStatus==0 else{exit(3)}
let req=VNRecognizeTextRequest();req.recognitionLanguages=["en-US","zh-Hans"];req.recognitionLevel = .accurate
try VNImageRequestHandler(url:file).perform([req])
for observation in req.results ?? [] {
 let line=observation.topCandidates(1).first?.string ?? ""
 if CommandLine.arguments.contains("--all") || line.range(of:"SCM_|scmdec|error|invalid|denied|not found|cannot|command|Traceback|usage|登录|不存在|failed|no such|gzip|base64|download|下载|exception|Permission|unsupported|already|connecting|授权|Cloud Shell",options:[.caseInsensitive,.regularExpression]) != nil {
  let safe=line.replacingOccurrences(of:"https?://[^ ]+|[A-Za-z0-9+/=_-]{25,}|[0-9]{8,}",with:"…",options:.regularExpression)
  print(String(safe.prefix(170)))
 }
}
