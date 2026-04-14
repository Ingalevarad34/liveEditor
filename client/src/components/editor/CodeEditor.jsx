import { useEffect, useMemo, useRef } from "react";
import Editor from "@monaco-editor/react";
import { editorLanguages } from "../../config/editorLanguages";

export default function CodeEditor({ language, value, onChange, onCursorChange, remoteCursors = [], readOnly = false }) {
  const selected = editorLanguages.find((item) => item.key === language);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationIdsRef = useRef([]);

  const decoratedCursors = useMemo(
    () => remoteCursors.filter((item) => item?.cursor?.lineNumber && item?.cursor?.column),
    [remoteCursors]
  );

  const handleMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.onDidChangeCursorPosition((event) => {
      onCursorChange?.({
        lineNumber: event.position.lineNumber,
        column: event.position.column
      });
    });
  };

  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const monaco = monacoRef.current;
    const nextDecorations = decoratedCursors.map((item, index) => ({
      range: new monaco.Range(
        item.cursor.lineNumber,
        item.cursor.column,
        item.cursor.lineNumber,
        item.cursor.column
      ),
      options: {
        className: `remote-cursor-line remote-cursor-${index % 6}`,
        afterContentClassName: `remote-cursor-label remote-cursor-${index % 6}`,
        hoverMessage: { value: `${item.name} is here` }
      }
    }));

    decorationIdsRef.current = editorRef.current.deltaDecorations(decorationIdsRef.current, nextDecorations);
  }, [decoratedCursors]);

  return (
    <div className="editor-container glass-panel">
      <Editor
        height="74vh"
        language={selected?.monaco || "javascript"}
        theme="vs-dark"
        value={value}
        onChange={(nextValue) => onChange(nextValue || "")}
        onMount={handleMount}
        options={{
          fontSize: 14,
          minimap: { enabled: false },
          wordWrap: "on",
          readOnly,
          scrollBeyondLastLine: false,
          padding: { top: 18 },
          roundedSelection: true
        }}
      />
    </div>
  );
}
