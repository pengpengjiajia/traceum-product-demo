import re

with open('screens/AddItemScreen.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Extract the status section safely
status_start = "          {/* 3. 实体状态 (Item Status) - Always Visible */}\n          <View style={[{ marginBottom: 20, paddingHorizontal: 20 }]}>"
# We know the end of the text block of status section
status_end = "变成一张泛黄的旧照片，封存回忆\"}\n              {status === \"已购买\" && \"点击归入分类，正式启用\"}\n            </Text>\n          </View>"

start_idx = content.find(status_start)
end_idx = content.find(status_end) + len(status_end)

if start_idx == -1 or end_idx == -1:
    print("Failed to find status section indices")
    exit(1)

status_block = content[start_idx:end_idx]

# We want to replace it with `{renderStatusSection()}`
# BUT we also want to preserve the comment
status_call = "          {/* 3. 实体状态 (Item Status) - Always Visible */}\n          {renderStatusSection()}"

# First remove the block
content = content[:start_idx] + status_call + content[end_idx:]

status_func = f"""  const renderStatusSection = () => {{
    return (
{status_block.replace("          {/* 3. 实体状态 (Item Status) - Always Visible */}\\n", "").replace("          <View", "      <View").replace("            ", "        ").replace("          </View>", "      </View>")}
    );
  }};

"""

# 2. Extract the details section
details_start = "          {/* 4. 基本信息 (Details Section) */}\n          <View\n            style={{ paddingHorizontal: 20, paddingBottom: 10, paddingTop: 20 }}\n          >"
details_end = "                    </TouchableOpacity>\n                  )}\n                </View>\n\n                {/* 待购买状态的专属提醒设定 */}"

start_idx2 = content.find(details_start)

# We need the full details end, which is right before "          {/* 5. 图片附件 (Images) */}"
images_marker = "          {/* 5. 图片附件 (Images) */}"
images_idx = content.find(images_marker, start_idx2)
end_idx2 = content.rfind("          </View>", start_idx2, images_idx) + len("          </View>")

if start_idx2 == -1 or images_idx == -1:
    print("Failed to find details section indices")
    exit(1)

details_block = content[start_idx2:end_idx2]
details_call = "          {/* 4. 基本信息 (Details Section) */}\n          {renderDetailsSection()}"

content = content[:start_idx2] + details_call + content[end_idx2:]

details_func = f"""  const renderDetailsSection = () => {{
    return (
{details_block.replace("          {/* 4. 基本信息 (Details Section) */}\\n", "").replace("          <View", "      <View").replace("            ", "        ").replace("          </View>", "      </View>")}
    );
  }};

"""

# Finally, inject the functions before `return (\n    <SafeAreaView`
return_stmt = "  return (\n    <SafeAreaView"
return_idx = content.find(return_stmt)

new_content = content[:return_idx] + "\n  // ==========================================\n  // RENDER HELPERS\n  // ==========================================\n\n" + status_func + details_func + content[return_idx:]

with open('screens/AddItemScreen.js', 'w', encoding='utf-8') as f:
    f.write(new_content)

print("Surgery success!")
