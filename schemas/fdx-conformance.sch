<?xml version="1.0" encoding="UTF-8"?>
<schema xmlns="http://purl.oclc.org/dsdl/schematron" queryBinding="xslt">
  <title>FDX semantic co-constraints</title>
  <pattern>
    <rule context="FinalDraft">
      <assert test="count(Content) = 1">FinalDraft must contain exactly one root Content element.</assert>
      <assert test="count(TitlePage) &lt;= 1">FinalDraft may contain at most one TitlePage.</assert>
      <assert test="count(Cast) &lt;= 1">FinalDraft may contain at most one Cast element.</assert>
    </rule>
    <rule context="Paragraph[@Number]">
      <assert test="@Type = 'Scene Heading'">Number is allowed only on a Scene Heading paragraph.</assert>
    </rule>
    <rule context="Paragraph[SceneProperties]">
      <assert test="@Type = 'Scene Heading'">SceneProperties is allowed only on a Scene Heading paragraph.</assert>
    </rule>
    <rule context="Paragraph[@Type = 'Scene Heading'][@Number and SceneProperties/@Number]">
      <assert test="@Number = SceneProperties/@Number">Scene numbers in Paragraph and SceneProperties must agree.</assert>
    </rule>
    <rule context="Paragraph[DualDialogue]">
      <assert test="not(Text)">A dual-dialogue container must not have direct Text runs.</assert>
      <assert test="count(DualDialogue) = 1">A dual-dialogue container must contain one DualDialogue element.</assert>
      <assert test="count(DualDialogue/Paragraph[@Type = 'Character']) = 2">DualDialogue must contain exactly two Character paragraphs.</assert>
    </rule>
    <rule context="DualDialogue/Paragraph[@Type = 'Character']">
      <assert test="following-sibling::Paragraph[1][@Type = 'Dialogue' or @Type = 'Parenthetical']">Each dual-dialogue speaker must be followed by Dialogue or Parenthetical.</assert>
    </rule>
    <rule context="SceneProperties/Summary">
      <assert test="count(Paragraph) = 1">Summary must contain exactly one Paragraph.</assert>
    </rule>
    <rule context="ScriptNote">
      <assert test="count(Paragraph) = 1">ScriptNote must contain exactly one Paragraph.</assert>
    </rule>
    <rule context="Text[@Style]">
      <assert test="@Style = '' or @Style = 'Bold' or @Style = 'Italic' or @Style = 'Underline' or @Style = 'Bold+Italic' or @Style = 'Bold+Underline' or @Style = 'Italic+Underline' or @Style = 'Bold+Italic+Underline'">Text Style must be empty or a canonical bold/italic/underline combination.</assert>
    </rule>
    <rule context="Paragraph[@StartsNewPage]">
      <assert test="@StartsNewPage = 'Yes' or @StartsNewPage = 'No'">StartsNewPage must be Yes or No.</assert>
    </rule>
    <rule context="Paragraph[not(@Type) and not(DualDialogue) and not(parent::Content/parent::TitlePage) and not(parent::Summary) and not(parent::ScriptNote)]">
      <assert test="false()">Untyped content Paragraph is allowed only for TitlePage, Summary, ScriptNote, or DualDialogue.</assert>
    </rule>
  </pattern>
</schema>
