interface FileSystemDirectoryHandle {
  readonly name: string;
}

interface Window {
  showDirectoryPicker(): Promise<FileSystemDirectoryHandle>;
}
