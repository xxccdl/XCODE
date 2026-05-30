const vscode = require('vscode');
const { LanguageClient } = require('vscode-languageclient/node');

let client;

function activate(context) {
  const serverModule = context.asAbsolutePath('../dist/xcode-lsp.js');
  client = new LanguageClient('xcode-lsp', 'XCODE Language Server', {
    command: 'node', args: [serverModule]
  }, { documentSelector: [{ scheme: 'file', language: 'xcode' }] });
  client.start();
}

function deactivate() {
  if (client) return client.stop();
}

module.exports = { activate, deactivate };
