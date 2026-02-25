const fs = require('fs');
const file = '/Users/luopengjia/Downloads/APP/screens/AddItemScreen.js';
let content = fs.readFileSync(file, 'utf8');

// 1. Replace Dynamic Basic Properties
content = content.replace(
  `                  {/* Grid Items 3+: Dynamic Basic Properties */}
                  {basicProperties.map((prop, index) => (
                    <View
                      key={prop.id}
                      style={[
                        styles.formGroup,
                        { width: '48%', marginBottom: 15 },
                      ]}
                    >
                      <View
                        style={{ flexDirection: 'row', alignItems: 'center' }}
                      >
                        <TouchableOpacity
                          disabled={!isBasicInfoEditing}
                          onPress={() => {
                            Alert.prompt(
                              '重命名信息',
                              '请输入新的信息名称（如品牌、尺码等）',
                              [
                                { text: '取消', style: 'cancel' },
                                {
                                  text: '确认',
                                  onPress: (newLabel) => {
                                    if (newLabel && newLabel.trim()) {
                                      const updatedProps = [...basicProperties];
                                      updatedProps[index].label =
                                        newLabel.trim();
                                      setBasicProperties(updatedProps);
                                    }
                                  },
                                },
                              ],
                              'plain-text',
                              prop.label
                            );
                          }}
                        >
                          <Text
                            style={[
                              styles.label,
                              {
                                fontSize: 13,
                                color: COLORS.secondaryText,
                                marginBottom: 0,
                              },
                            ]}
                          >
                            {prop.label}
                          </Text>
                        </TouchableOpacity>

                        {isBasicInfoEditing && (
                          <TouchableOpacity
                            style={{ marginLeft: 6 }}
                            onPress={() => {
                              const updatedProps = basicProperties.filter(
                                (_, i) => i !== index
                              );
                              setBasicProperties(updatedProps);
                            }}
                          >
                            <Ionicons
                              name="close-circle"
                              size={14}
                              color="#FF6B6B"
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            padding: 0,
                            paddingVertical: 8,
                            minHeight: 0,
                            borderBottomWidth: 1,
                            borderBottomColor: '#F0F0F0',
                            backgroundColor: 'transparent',
                            borderRadius: 0,
                          },
                        ]}
                        placeholder="未填写"
                        placeholderTextColor={COLORS.secondaryText}
                        value={prop.value}
                        onChangeText={(text) => {
                          const updatedProps = [...basicProperties];
                          updatedProps[index].value = text;
                          setBasicProperties(updatedProps);
                        }}
                      />
                    </View>
                  ))}`,
  `                  {/* Grid Items 3+: Dynamic Basic Properties */}
                  {basicProperties.map((prop, index) => (
                    <View
                      key={prop.id}
                      style={{
                        width: "48%",
                        marginBottom: 24,
                      }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <TouchableOpacity
                          disabled={!isBasicInfoEditing}
                          onPress={() => {
                            Alert.prompt(
                              "重命名信息",
                              "请输入新的信息名称（如品牌、尺码等）",
                              [
                                { text: "取消", style: "cancel" },
                                {
                                  text: "确认",
                                  onPress: (newLabel) => {
                                    if (newLabel && newLabel.trim()) {
                                      const updatedProps = [...basicProperties];
                                      updatedProps[index].label = newLabel.trim();
                                      setBasicProperties(updatedProps);
                                    }
                                  },
                                },
                              ],
                              "plain-text",
                              prop.label,
                            );
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#8E8E93",
                              marginBottom: 4,
                            }}
                          >
                            {prop.label}
                          </Text>
                        </TouchableOpacity>

                        {isBasicInfoEditing && (
                          <TouchableOpacity
                            style={{ marginLeft: 6, marginBottom: 4 }}
                            onPress={() => {
                              const updatedProps = basicProperties.filter(
                                (_, i) => i !== index,
                              );
                              setBasicProperties(updatedProps);
                            }}
                          >
                            <Ionicons
                              name="close-circle"
                              size={14}
                              color="#FF6B6B"
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                      <TextInput
                        style={{
                          fontSize: 18,
                          fontFamily: "NotoSerifSC_700Bold",
                          color: "#111",
                          padding: 0,
                          margin: 0,
                          lineHeight: 24,
                        }}
                        placeholder="未填写"
                        placeholderTextColor="#C7C7CC"
                        value={prop.value}
                        onChangeText={(text) => {
                          const updatedProps = [...basicProperties];
                          updatedProps[index].value = text;
                          setBasicProperties(updatedProps);
                        }}
                      />
                    </View>
                  ))}`
);

// 2. Replace "Add New Property" Button
content = content.replace(
  `                  {/* Grid Item Last: Add New Property Button (Only in Edit Mode) */}
                  {isBasicInfoEditing && (
                    <TouchableOpacity
                      style={[
                        styles.formGroup,
                        {
                          width: '48%',
                          marginBottom: 15,
                          justifyContent: 'center',
                        },
                      ]}
                      onPress={() => {
                        Alert.prompt(
                          '添加详细信息',
                          '例如：品牌、尺码、材质等',
                          [
                            { text: '取消', style: 'cancel' },
                            {
                              text: '添加',
                              onPress: (label) => {
                                if (label && label.trim()) {
                                  const newProp = {
                                    id: 'prop_' + Date.now().toString(36),
                                    label: label.trim(),
                                    value: '',
                                  };
                                  setBasicProperties([
                                    ...basicProperties,
                                    newProp,
                                  ]);
                                }
                              },
                            },
                          ],
                          'plain-text'
                        );
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingVertical: 8,
                          borderBottomWidth: 1,
                          borderBottomColor: 'transparent',
                          opacity: 0.6,
                        }}
                      >
                        <Ionicons
                          name="add-circle-outline"
                          size={16}
                          color={COLORS.primary}
                          style={{ marginRight: 4 }}
                        />
                        <Text style={{ fontSize: 13, color: COLORS.primary }}>
                          添加信息
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}`,
  `                  {/* Grid Item Last: Add New Property Button (Only in Edit Mode) */}
                  {isBasicInfoEditing && (
                    <TouchableOpacity
                      style={{
                        width: "48%",
                        marginBottom: 24,
                        justifyContent: "center",
                      }}
                      onPress={() => {
                        Alert.prompt(
                          "添加详细信息",
                          "例如：品牌、尺码、材质等",
                          [
                            { text: "取消", style: "cancel" },
                            {
                              text: "添加",
                              onPress: (label) => {
                                if (label && label.trim()) {
                                  const newProp = {
                                    id: "prop_" + Date.now().toString(36),
                                    label: label.trim(),
                                    value: "",
                                  };
                                  setBasicProperties([
                                    ...basicProperties,
                                    newProp,
                                  ]);
                                }
                              },
                            },
                          ],
                          "plain-text",
                        );
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          opacity: 0.6,
                        }}
                      >
                        <Ionicons
                          name="add-circle-outline"
                          size={18}
                          color="#8E8E93"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={{ fontSize: 14, color: "#8E8E93" }}>
                          添加信息
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}`
);

fs.writeFileSync(file, content);
console.log("Dynamic properties and Add button patched successfully.");
