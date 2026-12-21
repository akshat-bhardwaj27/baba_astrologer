from agent.tools import TOOLS, TOOL_FUNCTIONS

print("REGISTERED AI TOOLS")
print("=" * 40)

for tool in TOOLS:
    name = tool["function"]["name"]
    print("✓", name)

print("\nTotal tools:", len(TOOLS))
print("All tools registered successfully!")