const { PDFParse } = require('pdf-parse');

async function testExtraction() {
    console.log('Starting pdf-parse V2 API test...');

    if (PDFParse) {
        console.log('SUCCESS: PDFParse class is exported.');
        try {
            console.log('Attempting to instantiate PDFParse with dummy data...');
            // V2 requires { data: buffer } or { url: string }
            const dummyBuffer = Buffer.from('dummy pdf content');
            const parser = new PDFParse({ data: dummyBuffer });
            console.log('SUCCESS: Parser instance created.');

            // We expect this to fail parsing because it's not a real PDF, 
            // but if we get here, the library is loaded and API is correct.
            console.log('Attempting to get text (expecting PDF error)...');
            try {
                await parser.getText();
            } catch (err) {
                console.log('Expected parsing error occurred (as input is not real PDF):', err.message);
            }

        } catch (error) {
            console.error('FAILURE during instantiation:', error);
        }
    } else {
        console.error('FAILURE: PDFParse class not found in exports.');
        const fullExport = require('pdf-parse');
        console.log('Full export keys:', Object.keys(fullExport));
    }
}

testExtraction();
