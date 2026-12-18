package es.mestral.proveedores;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HolaController {

    @GetMapping("/api/hola")
    public String hola() {
        return "Mestral Fusta";
    }
}
