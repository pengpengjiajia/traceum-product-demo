const fs = require('fs');
const file = '/Users/luopengjia/Downloads/APP/screens/AddItemScreen.js';
let content = fs.readFileSync(file, 'utf8');

// 1. Remove borderBottom from header
content = content.replace(
  `            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: isBasicInfoExpanded ? 15 : 0,
            }}`,
  `            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: isBasicInfoExpanded ? 20 : 0,
            }}`
);

// 2. Add flexDirection: row wrap to container
content = content.replace(
  `              {status !== '待购买' && (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                  }}
                >`,
  `              {status !== '待购买' && (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                  }}
                >`
);

// 3. Replace Grid Item 1 (Date)
content = content.replace(
  `                  {/* Grid Item 1: Date */}
                  <View
                    style={[
                      styles.formGroup,
                      { width: '48%', marginBottom: 15 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.label,
                        { fontSize: 13, color: COLORS.secondaryText },
                      ]}
                    >
                      开始使用
                    </Text>
                    <TouchableOpacity
                      onPress={() => setIsCalendarVisible(true)}
                      style={{
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: '#F0F0F0',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          color: date
                            ? COLORS.primaryText
                            : COLORS.secondaryText,
                        }}
                      >
                        {date || 'YYYY-MM-DD'}
                      </Text>
                    </TouchableOpacity>
                  </View>`,
  `                  {/* Grid Item 1: Date */}
                  <View
                    style={{
                      width: "48%",
                      marginBottom: 24,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: "#8E8E93",
                        marginBottom: 4,
                      }}
                    >
                      开始使用
                    </Text>
                    <TouchableOpacity onPress={() => setIsCalendarVisible(true)}>
                      <Text
                        style={{
                          fontSize: 18,
                          fontFamily: "NotoSerifSC_700Bold",
                          color: date ? "#111" : "#C7C7CC",
                          lineHeight: 24,
                        }}
                      >
                        {date ? date.replace(/-/g, ".") : "YYYY.MM.DD"}
                      </Text>
                    </TouchableOpacity>
                  </View>`
);

// 4. Replace Grid Item 2 (Price)
content = content.replace(
  `                  {/* Grid Item 2: Price */}
                  <View
                    style={[
                      styles.formGroup,
                      { width: '48%', marginBottom: 15 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.label,
                        { fontSize: 13, color: COLORS.secondaryText },
                      ]}
                    >
                      价格 (元)
                    </Text>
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
                      placeholder="0.00"
                      placeholderTextColor={COLORS.secondaryText}
                      keyboardType="numeric"
                      value={price ? String(price) : ''}
                      onChangeText={setPrice}
                    />
                  </View>`,
  `                  {/* Grid Item 2: Price */}
                  <View
                    style={{
                      width: "48%",
                      marginBottom: 24,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: "#8E8E93",
                        marginBottom: 4,
                      }}
                    >
                      价格
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      {price ? (
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: "NotoSerifSC_700Bold",
                            color: "#111",
                            marginRight: 2,
                            marginTop: 2,
                          }}
                        >
                          ¥
                        </Text>
                      ) : null}
                      <TextInput
                        style={{
                          fontSize: 18,
                          fontFamily: "NotoSerifSC_700Bold",
                          color: "#111",
                          padding: 0,
                          margin: 0,
                          lineHeight: 24,
                          flex: 1,
                        }}
                        placeholder="0.00"
                        placeholderTextColor="#C7C7CC"
                        keyboardType="numeric"
                        value={price ? String(price) : ""}
                        onChangeText={setPrice}
                      />
                    </View>
                  </View>`
);

fs.writeFileSync(file, content);
console.log("Date and Price patched successfully.");
