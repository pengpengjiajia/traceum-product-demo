import re

with open('screens/AddItemScreen.js', 'r', encoding='utf-8') as f:
    text = f.read()

# Pattern for Status Section
status_pattern = re.compile(r'(          \{/\* 3\. 实体状态 \(Item Status\) - Always Visible \*/\}\n)(          <View.*?变成一张泛黄的旧照片，封存回忆"\}.*?\}\n            </Text>\n          </View>\n)', re.DOTALL)

status_match = status_pattern.search(text)
if not status_match:
    print("Could not find Status Section")
    exit(1)

status_jsx = status_match.group(2)
text = text[:status_match.start(2)] + "          {renderStatusSection()}\n" + text[status_match.end(2):]


# Pattern for Details Section
details_pattern = re.compile(r'(          \{/\* 4\. 基本信息 \(Details Section\) \*/\}\n)(          <View\n            style={{ paddingHorizontal: 20, paddingBottom: 10, paddingTop: 20 }}\n          >.*?)(?=\n          \{/\* 5\. 图片附件 \(Images\) \*/\})', re.DOTALL)

details_match = details_pattern.search(text)
if not details_match:
    print("Could not find Details Section")
    exit(1)

details_jsx = details_match.group(2)
text = text[:details_match.start(2)] + "          {renderDetailsSection()}\n" + text[details_match.end(2):]


# Build Functions
status_func = f"""
  const renderStatusSection = () => {{
    return (
{status_jsx}    );
  }};
"""

details_func = f"""
  const renderDetailsSection = () => {{
    return (
{details_jsx}    );
  }};
"""

# Insert functions before the return statement inside AddItemScreen
return_pattern = re.compile(r'  return \(\n    <SafeAreaView')
return_match = return_pattern.search(text)
if not return_match:
    print("Could not find return statement")
    exit(1)

insertion = f"""
  // ==========================================
  // RENDER HELPERS
  // ==========================================
{status_func}
{details_func}
"""

text = text[:return_match.start()] + insertion + text[return_match.start():]

with open('screens/AddItemScreen.js', 'w', encoding='utf-8') as f:
    f.write(text)

print("Surgery success!")
