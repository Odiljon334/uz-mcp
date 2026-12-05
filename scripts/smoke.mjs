import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function main() {
  const transport = new StdioClientTransport({
    command: "node",
    args: ["dist/index.js"],
  });
  const client = new Client({ name: "uz-mcp-smoke", version: "0.1.0" });

  try {
    await client.connect(transport);

    const { tools } = await client.listTools();
    assert.equal(tools.length, 7, `Expected 7 tools, got ${tools.length}`);

    const translitRes = await client.callTool({
      name: "transliterate",
      arguments: { text: "O'zbekiston", to: "cyrillic" },
    });
    const validateRes = await client.callTool({
      name: "validate_id",
      arguments: { kind: "phone", value: "+998901234567" },
    });
    const regionsRes = await client.callTool({
      name: "uz_regions",
      arguments: { query: "Chilonzor" },
    });

    const parseText = (res) => JSON.parse(res.content[0].text);
    const output = {
      tools: tools.map((t) => t.name),
      transliterate: parseText(translitRes),
      validate_id: parseText(validateRes),
      uz_regions: {
        count: parseText(regionsRes).count,
        top: parseText(regionsRes).results[0],
      },
    };

    console.log(JSON.stringify(output, null, 2));
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
