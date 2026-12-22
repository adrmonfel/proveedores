package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.CodigoProvincia;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
import es.mestral.proveedores.territorios.internal.domain.model.Provincia;
import es.mestral.proveedores.territorios.internal.domain.model.ProvinciaConRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.ProvinciaRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

@Component
public class ProvinciaEntityMapper {

	private final ComunidadEntityMapper comunidadMapper;

	public ProvinciaEntityMapper(ComunidadEntityMapper comunidadMapper) {
		this.comunidadMapper = comunidadMapper;
	}

	public Provincia toModel(ProvinciaEntity entity) {
		return new Provincia(new CodigoProvincia(entity.getCodigo()), NombreTerritorial.aNatural(entity.getNombre()),
				new CodigoComunidad(entity.getComunidad().getCodigo()));
	}

	public ProvinciaEntity toEntity(Provincia modelo, ComunidadEntity comunidad) {
		return new ProvinciaEntity(modelo.codigo().valor(), NombreTerritorial.aIne(modelo.nombre()), comunidad);
	}

	public ProvinciaConRecuento toModel(ProvinciaRecuento recuento) {
		return new ProvinciaConRecuento(toModel(recuento.provincia()), comunidadMapper.toModel(recuento.comunidad()),
				recuento.municipios());
	}

}
