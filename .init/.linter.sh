#!/bin/bash
cd /home/kavia/workspace/code-generation/to-do-list-application-338539-338554/to_do_frontend
npm run build
EXIT_CODE=$?
if [ $EXIT_CODE -ne 0 ]; then
   exit 1
fi

