// macOS JavaScript for Automation. The original Project D provisioning client owns this item.
ObjC.import('Foundation');
ObjC.import('Security');
function run() {
  if ($.SecKeychainSetUserInteractionAllowed(false) !== 0) throw Error('KEYCHAIN_UI_DISABLE_FAILED');
  const obj = ObjC.castRefToObject;
  const query = $.NSMutableDictionary.alloc.init;
  query.setObjectForKey(obj($.kSecClassGenericPassword), obj($.kSecClass));
  query.setObjectForKey($('com.project-d.starcraft-tmg.openai.dev'), obj($.kSecAttrService));
  query.setObjectForKey($('project-d-starcraft-tmg-dev'), obj($.kSecAttrAccount));
  query.setObjectForKey(obj($.kCFBooleanTrue), obj($.kSecReturnData));
  query.setObjectForKey(obj($.kSecMatchLimitOne), obj($.kSecMatchLimit));
  const result = Ref();
  const status = $.SecItemCopyMatching(query, result);
  if (status !== 0) throw Error('PROJECT_KEYCHAIN_STATUS_' + status);
  const data = obj(result[0]);
  if (data.length < 19 || data.length > 8192) throw Error('PROJECT_KEYCHAIN_VALUE_INVALID');
  const pipe = $.NSFileHandle.alloc.initWithFileDescriptorCloseOnDealloc(3, false);
  pipe.writeData(data);
  pipe.closeFile;
}
