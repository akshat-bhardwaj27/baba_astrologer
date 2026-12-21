
from agent.openrouter_agent import run_agent


command = """
I want to understand what the coming years may hold for me.

Here are my birth details:

Date of birth: 25 September 2015
Birth time: 13:29:13
Birth place: Bangalore
Latitude: 12.972
Longitude: 77.594
Timezone: 5.5

Please give me a personalised Vedic astrology reading.

Focus on:
1. My general personality and natural strengths.
2. Education and future career interests.
3. Family and relationships.
4. Personal growth.
5. Important periods in the coming years.

Use your Python astrology tools to calculate the relevant
information before interpreting it.

Explain everything in simple everyday English.

Do not show technical planetary tables or complicated
astrology terminology.

Avoid guaranteed predictions. Clearly distinguish
traditional astrological interpretations from facts.
"""

print("\n" + "=" * 60)
print("JYOTIPATH AI — PERSONAL LIFE READING")
print("=" * 60)

result = run_agent(command)

print("\nYOUR PERSONAL READING")
print("=" * 60)

print(result["answer"])

print("\nCALCULATIONS PERFORMED")

for item in result["tools_executed"]:
    print(item)

print("\nAgent rounds:", result["rounds_used"])
