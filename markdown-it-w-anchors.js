#!/usr/bin/env node
/*eslint no-console:0*/

// This is a copy of the markdown-it program modified to use the
// markdown-it-anchor extension.

'use strict';


var fs = require('fs');
var argparse = require('argparse');


////////////////////////////////////////////////////////////////////////////////

var cli = new argparse.ArgumentParser({
  prog: 'markdown-it',
  add_help: true
});

cli.add_argument('--no-html', {
  help:   'Disable embedded HTML',
  action: 'store_true'
});

cli.add_argument('-l', '--linkify', {
  help:   'Autolink text',
  action: 'store_true'
});

cli.add_argument('-t', '--typographer', {
  help:   'Enable smartquotes and other typographic replacements',
  action: 'store_true'
});

cli.add_argument('--trace', {
  help:   'Show stack trace on error',
  action: 'store_true'
});

cli.add_argument('file', {
  help: 'File to read',
  nargs: '?',
  default: '-'
});

cli.add_argument('-o', '--output', {
  help: 'File to write',
  default: '-'
});

var options = cli.parse_args();


function readFile(filename, encoding, callback) {
  if (options.file === '-') {
    // read from stdin
    var chunks = [];

    process.stdin.on('data', function (chunk) { chunks.push(chunk); });

    process.stdin.on('end', function () {
      return callback(null, Buffer.concat(chunks).toString(encoding));
    });
  } else {
    fs.readFile(filename, encoding, callback);
  }
}


////////////////////////////////////////////////////////////////////////////////

readFile(options.file, 'utf8', function (err, input) {
  var output, md;

  if (err) {
    if (err.code === 'ENOENT') {
      console.error('File not found: ' + options.file);
      process.exit(2);
    }

    console.error(
      options.trace && err.stack ||
      err.message ||
      String(err));

    process.exit(1);
  }

  md = require('markdown-it')({
    html: !options.no_html,
    xhtmlOut: false,
    typographer: options.typographer,
    linkify: options.linkify
  });

  md.use(require('markdown-it-anchor'));

  // Escape the figure spaces (U+2007) that indent Profiles table cells so they
  // don't get trimmed.
  input = input.replace(/^\|( *)(\u2007[\u2007 ]*)/gm, function (_, pad, run) {
    return '|' + pad + run.replace(/\u2007/g, '&#x2007;');
  });

  try {
    output = md.render(input);
    // Keep figure spaces escaped in the output HTML.
    output = output.replace(/\u2007/g, '&#8199;');

  } catch (e) {
    console.error(
      options.trace && e.stack ||
      e.message ||
      String(e));

    process.exit(1);
  }

  if (options.output === '-') {
    // write to stdout
    process.stdout.write(output);
  } else {
    fs.writeFileSync(options.output, output);
  }
});
