package main

import (
	"github.com/sloweyyy/GreenLedger/cloud/api"
	"log"
	"net/http"
	"os"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		if err := api.Migrate(); err != nil {
			log.Fatal(err)
		}
		return
	}
	log.Fatal(http.ListenAndServe("127.0.0.1:5194", http.HandlerFunc(api.Handler)))
}
