package es.mestral.proveedores.territorios.internal.persistence.dao.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "municipio")
public class MunicipioEntity {

	@Id
	@Column(length = 5)
	private String codigo;

	@Column(nullable = false, length = 100)
	private String nombre;

	/** El mismo nombre como se escribe normalmente, para buscar. Sale siempre de `nombre`. */
	@Column(name = "nombre_natural", nullable = false, length = 100)
	private String nombreNatural;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "provincia_codigo", nullable = false)
	private ProvinciaEntity provincia;

	/** Lo exige JPA. */
	protected MunicipioEntity() {
	}

	public MunicipioEntity(String codigo, String nombre, String nombreNatural, ProvinciaEntity provincia) {
		this.codigo = codigo;
		this.nombre = nombre;
		this.nombreNatural = nombreNatural;
		this.provincia = provincia;
	}

	public String getCodigo() {
		return codigo;
	}

	public String getNombre() {
		return nombre;
	}

	public String getNombreNatural() {
		return nombreNatural;
	}

	/** Los dos a la vez, para que no se pueda cambiar uno sin el otro. */
	public void setNombres(String nombre, String nombreNatural) {
		this.nombre = nombre;
		this.nombreNatural = nombreNatural;
	}

	public ProvinciaEntity getProvincia() {
		return provincia;
	}

}
