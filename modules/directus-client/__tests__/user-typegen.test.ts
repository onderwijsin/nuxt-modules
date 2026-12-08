import { fileURLToPath } from "node:url";
import { isDefined } from "@onderwijsin/nuxt-module-utils/shared";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { generateDirectusUserTypeDeclaration } from "../src/config/user-typegen";

describe("Directus current-user type generation", () => {
  it("infers a mapper's selected input and preserves its inferred response", () => {
    const configFile = fileURLToPath(new URL("./fixtures/user-mapper.ts", import.meta.url));
    const schemaFile = fileURLToPath(new URL("./fixtures/user-mapper-schema.ts", import.meta.url));
    const declarationFile = fileURLToPath(
      new URL("./fixtures/directus-user.d.ts", import.meta.url)
    );
    const declaration = generateDirectusUserTypeDeclaration(
      ["id", { trainee: ["id"] }, { school: ["name"], trainee: ["name"] }],
      configFile,
      true
    );
    const options: ts.CompilerOptions = {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.Preserve,
      types: [],
      paths: { "#directus": [schemaFile], "#directus-user": [declarationFile] }
    };
    const host = ts.createCompilerHost(options);
    const { fileExists, readFile } = host;
    host.fileExists = (file) => file === declarationFile || fileExists(file);
    host.getSourceFile = (file, languageVersion) => {
      const source = file === declarationFile ? declaration : readFile(file);
      return isDefined(source) ? ts.createSourceFile(file, source, languageVersion) : undefined;
    };
    const program = ts.createProgram([configFile], options, host);
    expect(
      ts.formatDiagnosticsWithColorAndContext(ts.getPreEmitDiagnostics(program), {
        getCurrentDirectory: host.getCurrentDirectory,
        getCanonicalFileName: host.getCanonicalFileName,
        getNewLine: host.getNewLine
      })
    ).toBe("");
  }, 15_000);

  it("keeps the SDK fallback and infers the mapper response without schema generation", () => {
    const declaration = generateDirectusUserTypeDeclaration(["id"], "/project/directus.config.ts");

    expect(declaration).toContain("type DirectusUser = SdkUser<Schema>;");
    expect(declaration).not.toContain("interface DirectusUserMapperTypes");
    expect(declaration).toContain(
      'type DirectusConfigSource = typeof import("/project/directus.config.ts")["default"];'
    );
    expect(declaration).toContain(
      "type ResolvedDirectusUserResponse = DirectusUserMapper extends (...args: never[]) => infer Result"
    );
  });

  it("emits a safe fallback while current-user fetching is disabled", () => {
    const declaration = generateDirectusUserTypeDeclaration([]);

    expect(declaration).toContain("type DirectusSelectedUser = Record<string, unknown>;");
    expect(declaration).toContain("export type SelectedDirectusUser = DirectusSelectedUser;");
    expect(declaration).toContain(
      "export type DirectusUserResponse = ResolvedDirectusUserResponse;"
    );
  });
});
