const fs = require("node:fs/promises");
const path = require("node:path");
const { withDangerousMod } = require("@expo/config-plugins");

const sourcePath = path.join(
  "node_modules",
  "expo-modules-core",
  "android",
  "src",
  "main",
  "java",
  "expo",
  "modules",
  "kotlin",
  "RuntimeContext.kt"
);

function replaceExactlyOnce(contents, search, replacement) {
  const firstIndex = contents.indexOf(search);
  if (firstIndex === -1 || contents.indexOf(search, firstIndex + search.length) !== -1) {
    throw new Error(`Could not uniquely locate Expo JSI initialization code: ${search}`);
  }

  return contents.slice(0, firstIndex) + replacement + contents.slice(firstIndex + search.length);
}

function withExpoModulesCoreJsiRetry(config) {
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const filePath = path.join(modConfig.modRequest.projectRoot, sourcePath);
      const contents = await fs.readFile(filePath, "utf8");
      const localContextMarker = "        val newJSIContext = JSIContext()";
      const assignedContextMarker = "        jsiContext = newJSIContext";

      if (contents.includes(localContextMarker) && contents.includes(assignedContextMarker)) {
        return modConfig;
      }

      if (contents.includes(localContextMarker) || contents.includes(assignedContextMarker)) {
        throw new Error("Expo JSI initialization patch is incomplete");
      }

      let updatedContents = replaceExactlyOnce(
        contents,
        "        jsiContext = JSIContext()",
        localContextMarker
      );
      updatedContents = replaceExactlyOnce(
        updatedContents,
        "jsiContext.installJSIForBridgeless(",
        "newJSIContext.installJSIForBridgeless("
      );
      updatedContents = replaceExactlyOnce(
        updatedContents,
        "jsiContext.installJSI(",
        "newJSIContext.installJSI("
      );

      const successLog = updatedContents.match(
        /^[ \t]*logger\.info\(".*JSI interop was installed"\)$/m
      );
      if (!successLog) {
        throw new Error("Could not locate Expo JSI initialization success log");
      }

      updatedContents = replaceExactlyOnce(
        updatedContents,
        successLog[0],
        `${assignedContextMarker}\n${successLog[0]}`
      );
      await fs.writeFile(filePath, updatedContents);
      return modConfig;
    },
  ]);
}

module.exports = withExpoModulesCoreJsiRetry;
