tell application "Google Chrome"
 repeat with w in windows
  set ix to 0
  repeat with t in tabs of w
   set ix to ix + 1
   if (URL of t) starts with "https://shell.aliyun.com/" then
    set active tab index of w to ix
    set index of w to 1
    activate
    return "Focused official Cloud Shell"
   end if
  end repeat
 end repeat
 error "Previously opened shell missing"
end tell
